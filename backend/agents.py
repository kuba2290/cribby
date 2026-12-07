from __future__ import annotations
from livekit.agents import(
    AutoSubscribe,
    JobContext,
    llm,
    WorkerOptions,
    WorkerType,
    cli
)
import os
import asyncio
import requests
import re
import json
import logging
import uuid
import datetime
import atexit
from typing import Annotated, Any, Dict, Literal, List, Optional
from dataclasses import asdict, dataclass, field
from livekit.agents.multimodal import MultimodalAgent
from english_promptv2 import INSTRUCTION, WELCOME_MESSAGE
from livekit.plugins import openai
from dotenv import load_dotenv


#from backend.api import AssitantFnc
from livekit.agents import metrics
from supabase import create_client, Client


load_dotenv()

# Initialize Supabase client
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_KEY")
supabase: Optional[Client] = None

# Set up logger
logger = logging.getLogger("cribby-agent")
logger.setLevel(logging.INFO)

# Log Supabase configuration status
if not supabase_url:
    logger.warning("SUPABASE_URL environment variable is not set")
if not supabase_key:
    logger.warning("SUPABASE_KEY environment variable is not set")

if supabase_url and supabase_key:
    try:
        logger.info(f"Initializing Supabase client with URL: {supabase_url[:20]}...")
        supabase = create_client(supabase_url, supabase_key)
        logger.info("Supabase client initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize Supabase client: {e}")
else:
    logger.warning("Supabase integration disabled due to missing credentials")

logger = logging.getLogger("cribby-agent")
logger.setLevel(logging.INFO)

# Global variable to store metrics collector for exit handler
global_metrics_collector = None

@dataclass
class CallMetrics:
    callType: str = "web call"  # can be web call, inbound, outbound
    callCost: float = 0.0  # Will be calculated based on token usage
    startTime: str = ""  # ISO format timestamp
    duration: float = 0.0  # Call duration in seconds
    phoneNumber: Optional[str] = None  # The phone number assigned to the Agent (None for web calls)
    customerNumber: str = ""  # The customer phone number
    transcript: List[Dict[str, str]] = field(default_factory=list)  # The conversation transcript
    dialogueTranscript: str = ""  # Continuous dialogue-style transcript
    sessionId: str = ""  # Session identifier - Also used as User_Id for Supabase

    def to_dict(self) -> Dict[str, Any]:
        result = {
            "callType": self.callType,
            "callCost": self.callCost,
            "startTime": self.startTime,
            "duration": self.duration,
            "customerNumber": self.customerNumber,
            "transcript": self.transcript,
            "dialogueTranscript": self.dialogueTranscript,
            "sessionId": self.sessionId
        }
        
        # Only include phoneNumber for non-web calls
        if self.callType != "web call" and self.phoneNumber:
            result["phoneNumber"] = self.phoneNumber
            
        return result

    def to_json(self) -> str:
        return json.dumps(self.to_dict(), indent=2)
        
    def to_supabase_record(self) -> Dict[str, Any]:
        """Convert to a format suitable for Supabase insertion"""
        # Create a copy of the dict representation
        record = self.to_dict().copy()
        
        # Convert transcript to JSON string for Supabase
        record["transcript"] = json.dumps(record["transcript"])
        
        # Add created_at timestamp
        record["created_at"] = datetime.datetime.now().isoformat()
        
        # Use sessionId for User_Id in Supabase since it expects a UUID format
        record["User_Id"] = self.sessionId
        
        # Remove the camelCase userId field as Supabase only has User_Id column
        if "userId" in record:
            del record["userId"]
        
        return record


class CallMetricsCollector:
    """Collects and manages call metrics."""
    
    def __init__(self, call_type: str = "web call"):
        # Generate session ID first
        session_id = str(uuid.uuid4())
        
        # Initialize the metrics
        self.metrics = CallMetrics(callType=call_type)
        self.metrics.sessionId = session_id  # Set the session ID
        
        self.start_time = datetime.datetime.now()
        self.metrics.startTime = self.start_time.isoformat()
        self.total_prompt_tokens = 0
        self.total_completion_tokens = 0
        self.is_finalized = False
        
        # Set phoneNumber based on call type
        if call_type != "web call":
            self.metrics.phoneNumber = "+15555550100"
        
        # Ensure EndMetrics directory exists
        os.makedirs("EndMetrics", exist_ok=True)
        
    def collect_llm_metrics(self, metrics_obj: metrics.LLMMetrics) -> None:
        """Collect LLM metrics and update cost calculation."""
        # Update token counts for cost calculation
        self.total_prompt_tokens += metrics_obj.prompt_tokens
        self.total_completion_tokens += metrics_obj.completion_tokens
        
        # Calculate cost (simplified - adjust rates as needed)
        prompt_cost = self.total_prompt_tokens * 0.0000005  # $0.0005 per 1000 tokens
        completion_cost = self.total_completion_tokens * 0.0000015  # $0.0015 per 1000 tokens
        self.metrics.callCost = prompt_cost + completion_cost
        
        # Save metrics after each update to ensure we don't lose data
        self._save_intermediate_metrics()
        
        logger.info(f"Updated cost calculation: ${self.metrics.callCost:.6f} (prompt tokens: {self.total_prompt_tokens}, completion tokens: {self.total_completion_tokens})")
    
    def add_message(self, role: str, content: str) -> None:
        """Add a message to the transcript."""
        # Skip empty messages
        if not content or content.strip() == "":
            return
            
        # Skip messages that are just HTML tags or formatting
        if content.strip() in ["<br>", "&nbsp;", "...", "…"]:
            return
        
        # Check if this is a duplicate message (sometimes happens with the streaming API)
        for existing_msg in self.metrics.transcript:
            if (existing_msg.get('role') == role and 
                existing_msg.get('content') == content):
                return
        
        # Add to the structured transcript
        self.metrics.transcript.append({
            "role": role,
            "content": content,
            "timestamp": datetime.datetime.now().isoformat()
        })
        
        # Add to the dialogue-style transcript
        if role == "assistant":
            self.metrics.dialogueTranscript += f"\nassistant: {content}"
        elif role == "user":
            self.metrics.dialogueTranscript += f"\nuser: {content}"
        elif role == "function":
            self.metrics.dialogueTranscript += f"\nfunction: {content}"
            
        # Save metrics after each update to ensure we don't lose transcript
        self._save_intermediate_metrics()
        
        logger.info(f"Added transcript message: {role}: {content[:50]}...")
    
    def _save_intermediate_metrics(self):
        """Save current metrics to a temporary file to prevent data loss."""
        try:
            temp_data = self.metrics.to_dict()
            # Add current duration
            end_time = datetime.datetime.now()
            temp_data["duration"] = (end_time - self.start_time).total_seconds()
            
            # Save to a temp file with the session ID
            filepath = os.path.join("EndMetrics", f"temp_{self.metrics.sessionId}.json")
            with open(filepath, "w") as f:
                json.dump(temp_data, f, indent=2)
        except Exception as e:
            logger.error(f"Error saving intermediate metrics: {e}")
    
    def set_customer_number(self, number: str) -> None:
        """Set the customer phone number."""
        self.metrics.customerNumber = number
    
    def set_call_type(self, call_type: str) -> None:
        """Set the call type (web call, inbound, outbound)."""
        self.metrics.callType = call_type
        # Update phoneNumber based on new call type
        if call_type == "web call":
            self.metrics.phoneNumber = None
        else:
            self.metrics.phoneNumber = "+15555550100"
    
    def finalize(self) -> Dict[str, Any]:
        """Finalize metrics calculation and return the data."""
        if self.is_finalized:
            return self.metrics.to_dict()
            
        end_time = datetime.datetime.now()
        self.metrics.duration = (end_time - self.start_time).total_seconds()
        
        # Ensure cost is not zero by setting a minimum if no tokens were processed
        if self.metrics.callCost == 0.0 and len(self.metrics.transcript) > 1:
            # Estimate based on transcript length if no token data
            estimated_tokens = sum(len(msg.get("content", "")) for msg in self.metrics.transcript) // 4
            self.metrics.callCost = estimated_tokens * 0.000001  # Rough estimate
            logger.info(f"No token data available, estimated cost: ${self.metrics.callCost:.6f}")
            
        self.is_finalized = True
        return self.metrics.to_dict()
    
    def send_to_supabase(self) -> bool:
        """Send metrics data to Supabase table."""
        if supabase is None:
            logger.warning("Supabase client not initialized, can't send metrics to database")
            return False
            
        try:
            # Prepare the record for Supabase
            record = self.metrics.to_supabase_record()
            logger.info(f"Preparing to send call metrics to Supabase: {self.metrics.sessionId}")
            
            # Log the record structure (without sensitive data)
            safe_record = {k: (v if k not in ['transcript', 'dialogueTranscript'] else '[CONTENT OMITTED]') for k, v in record.items()}
            logger.info(f"Record structure to insert: {json.dumps(safe_record)}")
            
            # Insert into the 'call_metrics' table (you can change the table name as needed)
            table_name = 'call_metrics' 
            logger.info(f"Inserting into Supabase table: {table_name}")
            
            # Try to insert the record
            response = supabase.table(table_name).insert(record).execute()
            
            # Check the response
            if hasattr(response, 'data') and response.data:
                logger.info(f"Successfully sent metrics to Supabase: {self.metrics.sessionId}")
                logger.info(f"Supabase response data: {response.data}")
                return True
            else:
                # Log more details about the response
                logger.error(f"Failed to send metrics to Supabase - empty response data")
                logger.error(f"Response object: {dir(response)}")
                if hasattr(response, 'error'):
                    logger.error(f"Error from Supabase: {response.error}")
                return False
                
        except Exception as e:
            logger.error(f"Error sending metrics to Supabase: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return False

    def save_to_file(self, filename: Optional[str] = None) -> str:
        """Save metrics to a JSON file in EndMetrics folder and return the filename."""
        if not self.is_finalized:
            self.finalize()
            
        if filename is None:
            filename = f"call_metrics_{self.metrics.sessionId}.json"
        
        filepath = os.path.join("EndMetrics", filename)
        
        with open(filepath, "w") as f:
            f.write(self.metrics.to_json())
        
        # Clean up temp file if it exists
        temp_path = os.path.join("EndMetrics", f"temp_{self.metrics.sessionId}.json")
        try:
            if os.path.exists(temp_path):
                os.remove(temp_path)
        except Exception:
            pass
        
        # Send data to Supabase if client is available
        logger.info("Attempting to send call metrics to Supabase...")
        success = self.send_to_supabase()
        if success:
            logger.info("Successfully sent call metrics to Supabase!")
        else:
            logger.warning("Failed to send call metrics to Supabase. Check logs for details.")
            
        return filepath

def save_metrics_on_exit():
    """Exit handler to save metrics before shutting down"""
    if global_metrics_collector and not global_metrics_collector.is_finalized:
        try:
            logger.info("Application exiting - saving final metrics...")
            metrics_data = global_metrics_collector.finalize()
            metrics_file = global_metrics_collector.save_to_file()
            logger.info(f"Final call metrics saved to {metrics_file}")
            logger.info(f"Final call summary: type={metrics_data['callType']}, duration={metrics_data['duration']:.2f}s, cost=${metrics_data['callCost']:.6f}")
        except Exception as e:
            logger.error(f"Error saving metrics on exit: {e}")

# Register the exit handler to run when the application exits
atexit.register(save_metrics_on_exit)

@dataclass
class SessionConfig:
    instructions: str
    voice: str
    temperature: float
    modalities: list[str]
    turn_detection: openai.realtime.ServerVadOptions

    def __post_init__(self):
        if self.modalities is None:
            self.modalities = ["audio", "text"]

    def to_dict(self):
        return asdict(self)

class AssistantFunctions(llm.FunctionContext):
    """This class defines functions that the assistant will call."""

    @llm.ai_callable(
        description="Called when a user wants to receive property details via email. This function sends an email with property information."
    )
    async def send_email(
        self,
        email: Annotated[
            str,
            llm.TypeInfo(
                description="The email address to send property details to"
            ),
        ],
        name: Annotated[
            str,
            llm.TypeInfo(
                description="The name of the person requesting property details"
            ),
        ],
        property_type: Annotated[
            str,
            llm.TypeInfo(
                description="The type of property the user is interested in (e.g., apartment, house, villa)"
            ),
        ],
        location: Annotated[
            str,
            llm.TypeInfo(
                description="The preferred location for the property"
            ),
        ] = "",
        budget: Annotated[
            str,
            llm.TypeInfo(
                description="The user's budget for the property"
            ),
        ] = "",
    ):
        # Validate email
        if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
            return "The email address seems incorrect. Please provide a valid one."

        # Webhook call to send the email
        try:
            webhook_url = f"{os.getenv('https://hook.eu2.make.com/59sfyqjlwi9jxox16vpjedjdpt91g867')}"
            headers = {'Content-Type': 'application/json'}
            data = {
                'email': email,
                'name': name,
                'action': 'send_email',
                'property_type': property_type,
                'location': location,
                'budget': budget
            }
            response = requests.post(webhook_url, json=data, headers=headers)
            response.raise_for_status()

            # Return success message
            return f"Email with property details has been sent to {email}. Please check your inbox shortly."

        except requests.RequestException as e:
            print(f"Error sending email: {e}")
            return "There was an error sending the email. Please try again later."

    @llm.ai_callable(
        description="Called when a user wants to receive property details via SMS. This function sends an SMS with property information."
    )
    async def send_sms(
        self,
        phone_number: Annotated[
            str,
            llm.TypeInfo(
                description="The phone number to send property details to (include country code)"
            ),
        ],
        name: Annotated[
            str,
            llm.TypeInfo(
                description="The name of the person requesting property details"
            ),
        ],
        property_type: Annotated[
            str,
            llm.TypeInfo(
                description="The type of property the user is interested in (e.g., apartment, house, villa)"
            ),
        ],
        location: Annotated[
            str,
            llm.TypeInfo(
                description="The preferred location for the property"
            ),
        ] = "",
        budget: Annotated[
            str,
            llm.TypeInfo(
                description="The user's budget for the property"
            ),
        ] = "",
    ):
        # Validate phone number (basic validation)
        if not re.match(r"^\+?[0-9]{10,15}$", phone_number):
            return "The phone number seems incorrect. Please provide a valid one with country code."

        # Webhook call to send the SMS
        try:
            webhook_url = f"{os.getenv('https://hook.eu2.make.com/59sfyqjlwi9jxox16vpjedjdpt91g867')}"
            headers = {'Content-Type': 'application/json'}
            data = {
                'phone': phone_number,
                'name': name,
                'action': 'send_sms',
                'property_type': property_type,
                'location': location,
                'budget': budget
            }
            response = requests.post(webhook_url, json=data, headers=headers)
            response.raise_for_status()

            # Return success message
            return f"SMS with property details has been sent to {phone_number}. You should receive it shortly."

        except requests.RequestException as e:
            print(f"Error sending SMS: {e}")
            return "There was an error sending the SMS. Please try again later."

async def entrypoint(ctx: JobContext):
    global global_metrics_collector
    
    logger.info(f"Connecting to room {ctx.room.name}")
    await ctx.connect(auto_subscribe=AutoSubscribe.SUBSCRIBE_ALL)
    await ctx.wait_for_participant()
    
    # Determine call type based on room name prefix
    call_type = "web call"
    if ctx.room.name.startswith("cribby-"):
        call_type = "inbound"
    
    # Initialize call metrics collector
    metrics_collector = CallMetricsCollector(call_type=call_type)
    global_metrics_collector = metrics_collector  # Store in global for exit handler
    
    # Get customer phone number from participant metadata if available
    remote_participant = next(iter(ctx.room.remote_participants.values()), None)
    if remote_participant and hasattr(remote_participant, "metadata"):
        try:
            metadata = json.loads(remote_participant.metadata)
            if "phone" in metadata:
                metrics_collector.set_customer_number(metadata["phone"])
        except (json.JSONDecodeError, AttributeError):
            pass
    
    # Configure turn detection for better conversation flow
    turn_detection = openai.realtime.ServerVadOptions(
        threshold=0.5,  # Confidence threshold for detecting speech
        prefix_padding_ms=200,  # Padding before speech is detected
        silence_duration_ms=300,  # Duration of silence to consider turn complete
    )
    
    # Create session config
    config = SessionConfig(
        instructions=INSTRUCTION,
        voice="shimmer",
        temperature=0.8,
        modalities=["audio", "text"],
        turn_detection=turn_detection
    )
    
    logger.info(f"Starting MultimodalAgent with config: {config.to_dict()}")
    
    model = openai.realtime.RealtimeModel(
        instructions=config.instructions,
        voice=config.voice,
        temperature=config.temperature,
        modalities=config.modalities,
        turn_detection=config.turn_detection
    )
    
    # Create function context
    assistant_fnc = AssistantFunctions()
    
    # Create and start the agent with function context
    assistant = MultimodalAgent(model=model, fnc_ctx=assistant_fnc)
    assistant.start(ctx.room)
    
    # Wait a moment for the session to be created
    await asyncio.sleep(1)
    
    session = model.sessions[0]
    
    # Add welcome message to transcript
    metrics_collector.add_message("assistant", WELCOME_MESSAGE)
    
    session.conversation.item.create(
        llm.ChatMessage(
            role="assistant",
            content=WELCOME_MESSAGE
        )
    )
    
    # Create initial response to ensure we start listening
    session.response.create()
    
    last_transcript_id = None
    
    # Collect LLM metrics
    @assistant.on("metrics_collected")
    def on_metrics_collected(metrics_obj: metrics.AgentMetrics):
        if isinstance(metrics_obj, metrics.LLMMetrics):
            metrics_collector.collect_llm_metrics(metrics_obj)
            logger.info(f"LLM metrics: prompt={metrics_obj.prompt_tokens}, completion={metrics_obj.completion_tokens}")
    
    # Capture user speech when committed - based on the example code
    @assistant.on("user_speech_committed")
    def on_user_speech_committed(msg):
        # Handle different message formats
        try:
            if isinstance(msg, str):
                # If msg is directly a string
                content = msg
            elif hasattr(msg, 'content'):
                # If msg is an object with content attribute
                if isinstance(msg.content, list):
                    content = "\n".join("[image]" if isinstance(x, llm.ChatImage) else str(x) for x in msg.content)
                else:
                    content = msg.content if isinstance(msg.content, str) else str(msg.content)
            else:
                # Fallback - convert whatever we got to string
                content = str(msg)
            
            if content:
                logger.info(f"User speech committed: {content[:50]}...")
                # Make sure we capture user messages
                metrics_collector.add_message("user", content)
                
                # Create the chat message for handling
                chat_msg = llm.ChatMessage(role="user", content=content)
                handle_query(chat_msg)
        except Exception as e:
            logger.error(f"Error processing user speech: {e}")
            # Try to salvage something from the message
            try:
                salvaged_content = str(msg)
                logger.info(f"Salvaged user content: {salvaged_content[:50]}...")
                metrics_collector.add_message("user", salvaged_content)
                chat_msg = llm.ChatMessage(role="user", content=salvaged_content)
                handle_query(chat_msg)
            except Exception as e2:
                logger.error(f"Could not salvage user speech: {e2}")
    
    # Add a more robust speech transcription handler
    @session.on("speech_transcribed")
    def on_speech_transcribed(transcript):
        try:
            if transcript and hasattr(transcript, "text") and transcript.text:
                logger.info(f"Speech transcribed: {transcript.text[:50]}...")
                # Only add finalized transcriptions to avoid duplicates
                if hasattr(transcript, "is_final") and transcript.is_final:
                    metrics_collector.add_message("user", transcript.text)
        except Exception as e:
            logger.error(f"Error processing speech transcription: {e}")
    
    # Also add another event handler for direct speech
    @assistant.on("user_stopped_speaking")
    def on_user_stopped_speaking():
        logger.info("User stopped speaking event received")
        # We might be able to capture the speech here in some cases
    
    # Capture real-time transcription of user speech
    @session.on("input_speech_transcription")
    def on_input_speech_transcription(transcription):
        if transcription and hasattr(transcription, "text") and transcription.text:
            # Only log - don't add to metrics yet since this is intermediate
            logger.info(f"User speech transcription: {transcription.text[:50]}...")
    
    # Capture when agent stops speaking to get the full text
    @assistant.on("agent_stopped_speaking")  
    def on_agent_stopped_speaking():
        try:
            # This is how the example gets the agent's spoken text
            if hasattr(assistant, "_playing_handle") and hasattr(assistant._playing_handle, "_tr_fwd"):
                agent_text = assistant._playing_handle._tr_fwd.played_text
                if agent_text:
                    logger.info(f"Agent stopped speaking, text: {agent_text[:50]}...")
                    metrics_collector.add_message("assistant", agent_text)
        except Exception as e:
            logger.error(f"Error getting agent text: {e}")
    
    # Alternative way to capture assistant messages
    @assistant.on("agent_speech_committed")
    def on_agent_speech_committed(msg: llm.ChatMessage):
        if msg and hasattr(msg, "content"):
            content = msg.content if isinstance(msg.content, str) else str(msg.content)
            logger.info(f"Agent speech committed: {content[:50]}...")
            metrics_collector.add_message("assistant", content)
    
    # Capture function call results
    @assistant.on("function_calls_finished")
    def on_function_calls_finished(result):
        if result and isinstance(result, str):
            logger.info(f"Function call result: {result[:50]}...")
            metrics_collector.add_message("function", result)
    
    # Debug message to see when user utterances are received
    @session.on("utterance_created")
    def on_utterance_created(utterance):
        logger.info(f"Utterance created: {str(utterance)[:50]}...")
        
    def handle_query(msg: llm.ChatMessage):
        # Make sure we add the message to the conversation
        session.conversation.item.create(
            llm.ChatMessage(
                role="user",
                content=msg.content
            )
        )
        
        # Create assistant response
        session.response.create()
    
    @session.on("input_speech_started")
    def on_input_speech_started():
        nonlocal last_transcript_id
        remote_participant = next(iter(ctx.room.remote_participants.values()), None)
        if not remote_participant:
            return

        track_sid = next(
            (
                track.sid
                for track in remote_participant.track_publications.values()
                if track.source == "microphone"
            ),
            None,
        )
        if last_transcript_id:
            asyncio.create_task(
                send_transcription(
                    ctx, remote_participant, track_sid, last_transcript_id, ""
                )
            )

        new_id = str(uuid.uuid4())
        last_transcript_id = new_id
        asyncio.create_task(
            send_transcription(
                ctx, remote_participant, track_sid, new_id, "…", is_final=False
            )
        )
    
    @session.on("input_speech_transcription_completed")
    def on_input_speech_transcription_completed(event):
        nonlocal last_transcript_id
        if last_transcript_id:
            remote_participant = next(iter(ctx.room.remote_participants.values()), None)
            if not remote_participant:
                return

            track_sid = next(
                (
                    track.sid
                    for track in remote_participant.track_publications.values()
                    if track.source == "microphone"
                ),
                None,
            )
            asyncio.create_task(
                send_transcription(
                    ctx, remote_participant, track_sid, last_transcript_id, ""
                )
            )
            last_transcript_id = None
    
    @session.on("input_speech_transcription_failed")
    def on_input_speech_transcription_failed(event):
        nonlocal last_transcript_id
        if last_transcript_id:
            remote_participant = next(iter(ctx.room.remote_participants.values()), None)
            if not remote_participant:
                return

            track_sid = next(
                (
                    track.sid
                    for track in remote_participant.track_publications.values()
                    if track.source == "microphone"
                ),
                None,
            )

            error_message = "⚠️ Transcription failed"
            asyncio.create_task(
                send_transcription(
                    ctx,
                    remote_participant,
                    track_sid,
                    last_transcript_id,
                    error_message,
                )
            )
            last_transcript_id = None
    
    async def send_transcription(
        ctx: JobContext,
        participant,
        track_sid: str,
        segment_id: str,
        text: str,
        is_final: bool = True,
    ):
        try:
            transcription = {
                "participant_identity": participant.identity,
                "track_sid": track_sid,
                "segments": [
                    {
                        "id": segment_id,
                        "text": text,
                        "start_time": 0,
                        "end_time": 0,
                        "language": "en",
                        "final": is_final,
                    }
                ],
            }
            await ctx.room.local_participant.publish_transcription(transcription)
        except Exception as e:
            logger.error(f"Error sending transcription: {e}")

    # Keep the agent running
    try:
        # Fixed the participants check - use remote_participants instead
        while len(ctx.room.remote_participants) > 0:
            await asyncio.sleep(1)
    except Exception as e:
        logger.error(f"Error in main loop: {e}")
    finally:
        # Finalize and save metrics
        metrics_data = metrics_collector.finalize()
        metrics_file = metrics_collector.save_to_file(f"call_metrics_{metrics_collector.metrics.sessionId}.json")
        logger.info(f"Call metrics saved to {metrics_file}")
        logger.info(f"Call summary: type={metrics_data['callType']}, duration={metrics_data['duration']:.2f}s, cost=${metrics_data['callCost']:.6f}")
        # Also log the dialogue transcript
        logger.info(f"Dialogue transcript:\n{metrics_data['dialogueTranscript']}")

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint, worker_type=WorkerType.ROOM))
