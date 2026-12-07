import asyncio
import datetime
import time
import json
import aiohttp
from livekit import agents, rtc, api
from typing import Annotated, List, Dict, Any, Optional
import re
import os
import requests
import json
from dotenv import load_dotenv
from livekit.agents import llm
from livekit.agents import AutoSubscribe, WorkerOptions, cli, JobContext
from livekit.agents.pipeline import VoicePipelineAgent, AgentTranscriptionOptions
from livekit.plugins import openai, silero
from livekit.plugins.deepgram import stt as deepgram_stt
from livekit.plugins.elevenlabs import tts as elevenlabs  # Import ElevenLabs TTS
from prompt import INSTRUCTION
# from custom_tts import CustomTTS  # Comment out custom TTS import
import uuid
from livekit.agents import metrics
import logging
import atexit
from dataclasses import dataclass, field
from supabase import create_client, Client

load_dotenv()

# Initialize Supabase client
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_KEY")
supabase: Optional[Client] = None

# Set up logger for better visibility
logger = logging.getLogger("cribby-agent")
logger.setLevel(logging.INFO)

# Add a file handler to ensure logs are saved
try:
    os.makedirs("logs", exist_ok=True)
    file_handler = logging.FileHandler("logs/cribby-agent.log")
    file_handler.setFormatter(logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s'))
    logger.addHandler(file_handler)
except Exception as e:
    print(f"Warning: Could not set up file logging: {e}")

# Add a console handler for immediate feedback
console_handler = logging.StreamHandler()
console_handler.setFormatter(logging.Formatter('%(levelname)s: %(message)s'))
logger.addHandler(console_handler)

# Log Supabase configuration status
if not supabase_url:
    logger.warning("SUPABASE_URL environment variable is not set")
elif len(supabase_url) < 10:  # Basic validation
    logger.warning(f"SUPABASE_URL environment variable is invalid: {supabase_url}")

if not supabase_key:
    logger.warning("SUPABASE_KEY environment variable is not set")
elif len(supabase_key) < 20:  # Basic validation
    logger.warning(f"SUPABASE_KEY environment variable may be invalid (too short)")

if supabase_url and supabase_key:
    try:
        logger.info(f"Initializing Supabase client with URL: {supabase_url[:20]}...")
        supabase = create_client(supabase_url, supabase_key)
        
        # Test connection by making a simple query
        try:
            test_response = supabase.table('call_metrics').select('count', count='exact').limit(1).execute()
            logger.info(f"Supabase connection test successful - count: {test_response.count if hasattr(test_response, 'count') else 'unknown'}")
            logger.info("Supabase client initialized and working correctly")
        except Exception as test_err:
            logger.warning(f"Supabase client initialized but test query failed: {test_err}")
            # Still keep the client as it might work for some operations
            
    except Exception as e:
        logger.error(f"Failed to initialize Supabase client: {e}")
        supabase = None  # Ensure it's None if initialization failed
else:
    logger.warning("Supabase integration disabled due to missing credentials")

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
    summary: str = ""  # One-line summary of the call
    sentiment: int = -1  # Interest level on 0-5 scale (-1 means not yet analyzed)
    appointmentBooked: bool = False  # Whether an appointment was booked during the call
    
    # Additional fields for detailed cost breakdown
    llmCost: float = 0.0
    sttCost: float = 0.0
    ttsCost: float = 0.0
    
    # Usage metrics
    promptTokens: int = 0
    completionTokens: int = 0
    sttDurationSeconds: float = 0.0
    ttsDurationSeconds: float = 0.0
    ttsCharacters: int = 0

    def to_dict(self) -> Dict[str, Any]:
        result = {
            "callType": self.callType,
            "callCost": self.callCost,
            "startTime": self.startTime,
            "duration": self.duration,
            "customerNumber": self.customerNumber,
            "transcript": self.transcript,
            "dialogueTranscript": self.dialogueTranscript,
            "sessionId": self.sessionId,
            "summary": self.summary,
            "sentiment": self.sentiment,
            "appointmentBooked": self.appointmentBooked,
            "llmCost": self.llmCost,
            "sttCost": self.sttCost,
            "ttsCost": self.ttsCost,
            "promptTokens": self.promptTokens,
            "completionTokens": self.completionTokens,
            "sttDurationSeconds": self.sttDurationSeconds,
            "ttsDurationSeconds": self.ttsDurationSeconds,
            "ttsCharacters": self.ttsCharacters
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
        
        try:
            # Ensure transcript is properly serialized
            if isinstance(record["transcript"], list):
                # Make a safe copy of transcript items with potential problematic values handled
                safe_transcript = []
                for msg in record["transcript"]:
                    safe_msg = msg.copy()
                    # Ensure all values are strings or basic types
                    for k, v in safe_msg.items():
                        if not isinstance(v, (str, int, float, bool, type(None))):
                            safe_msg[k] = str(v)
                    safe_transcript.append(safe_msg)
                # Convert to JSON string for Supabase
                record["transcript"] = json.dumps(safe_transcript)
            else:
                # If transcript is not a list, store as empty JSON array
                record["transcript"] = "[]"
        except Exception as e:
            # If there's any error in transcript processing, store an empty array
            logger.error(f"Error processing transcript for Supabase: {e}")
            record["transcript"] = "[]"
        
        # Add created_at timestamp in ISO format
        record["created_at"] = datetime.datetime.now().isoformat()
        
        # Use sessionId for User_Id in Supabase
        record["User_Id"] = self.sessionId
        
        # Remove fields that might not be in the Supabase schema
        # These are the core fields we know must exist in the table
        essential_fields = [
            "User_Id", "callType", "callCost", "startTime", 
            "duration", "customerNumber", "transcript", 
            "dialogueTranscript", "sessionId", "created_at"
        ]
        
        # Create a new dictionary with only the essential fields
        filtered_record = {k: record[k] for k in essential_fields if k in record}
        
        # Optional fields - only include if the table supports them
        optional_fields = [
            "phoneNumber", "llmCost", "sttCost", "ttsCost",
            "promptTokens", "completionTokens", "sttDurationSeconds",
            "ttsDurationSeconds", "ttsCharacters", "summary", "sentiment",
            "appointmentBooked"
        ]
        
        # Add optional fields if they exist in the original record
        for field in optional_fields:
            if field in record:
                filtered_record[field] = record[field]
        
        return filtered_record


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
        self.is_finalized = False
        
        # Set phoneNumber based on call type
        if call_type != "web call":
            self.metrics.phoneNumber = "+15555550100"
        
        # Ensure EndMetrics directory exists
        os.makedirs("EndMetrics", exist_ok=True)
        
    def collect_llm_metrics(self, metrics_obj: metrics.LLMMetrics) -> None:
        """Collect LLM metrics and update cost calculation."""
        # Update token counts
        self.metrics.promptTokens += metrics_obj.prompt_tokens
        self.metrics.completionTokens += metrics_obj.completion_tokens
        
        # Update LLM cost calculation
        prompt_cost = self.metrics.promptTokens * 0.000005  # $0.005 per 1K prompt tokens
        completion_cost = self.metrics.completionTokens * 0.000015  # $0.015 per 1K completion tokens
        self.metrics.llmCost = prompt_cost + completion_cost
        
        # Update total cost
        self._update_total_cost()
        
        # Save metrics after each update to ensure we don't lose data
        self._save_intermediate_metrics()
        
        logger.info(f"Collected LLM metrics: prompt={metrics_obj.prompt_tokens}, completion={metrics_obj.completion_tokens}")
        
    def collect_stt_metrics(self, metrics_obj: metrics.STTMetrics) -> None:
        """Collect Speech-to-Text metrics and update cost calculation."""
        # Update audio duration for STT
        self.metrics.sttDurationSeconds += metrics_obj.audio_duration
        
        # Update STT cost calculation
        stt_minutes = self.metrics.sttDurationSeconds / 60.0
        self.metrics.sttCost = stt_minutes * 0.0139  # $0.0139 per minute for Deepgram Nova
        
        # Update total cost
        self._update_total_cost()
        
        # Save metrics after each update
        self._save_intermediate_metrics()
        
        logger.info(f"Collected STT metrics: audio_duration={metrics_obj.audio_duration:.2f}s, total={self.metrics.sttDurationSeconds:.2f}s")
        
    def collect_tts_metrics(self, metrics_obj: metrics.TTSMetrics) -> None:
        """Collect Text-to-Speech metrics and update cost calculation."""
        # Update audio duration and character count for TTS
        self.metrics.ttsDurationSeconds += metrics_obj.audio_duration
        self.metrics.ttsCharacters += metrics_obj.characters_count
        
        # Update TTS cost calculation
        tts_minutes = self.metrics.ttsDurationSeconds / 60.0
        self.metrics.ttsCost = tts_minutes * 0.006  # $0.006 per minute for ElevenLabs Turbo
        
        # Update total cost
        self._update_total_cost()
        
        # Save metrics after each update
        self._save_intermediate_metrics()
        
        logger.info(f"Collected TTS metrics: audio_duration={metrics_obj.audio_duration:.2f}s, chars={metrics_obj.characters_count}, total_duration={self.metrics.ttsDurationSeconds:.2f}s")
        
    def _update_total_cost(self) -> None:
        """Update the total cost by summing all individual costs."""
        self.metrics.callCost = self.metrics.llmCost + self.metrics.sttCost + self.metrics.ttsCost
        
        logger.info(
            f"Updated total cost: ${self.metrics.callCost:.6f} (LLM=${self.metrics.llmCost:.6f}, "
            f"STT=${self.metrics.sttCost:.6f}, TTS=${self.metrics.ttsCost:.6f})"
        )
    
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
    
    async def generate_call_summary(self) -> str:
        """Generate a one-line summary of the call using OpenAI."""
        if not self.metrics.transcript or len(self.metrics.transcript) < 2:
            return "No meaningful conversation to summarize"
            
        try:
            # Create a formatted version of the dialogue transcript for the model
            formatted_transcript = self.metrics.dialogueTranscript
            
            # Use OpenAI to generate a summary
            import openai as openai_client
            
            # Configure the OpenAI client
            openai_client.api_key = os.getenv("OPENAI_API_KEY")
            
            # Check if API key is available
            if not openai_client.api_key:
                logger.error("OPENAI_API_KEY environment variable is not set. Cannot generate summary.")
                return "Summary generation failed: No OpenAI API key"
            
            prompt = f"""
            Below is a transcript of a conversation between a real estate agent named Kemisola and a potential client.
            Create a ONE-LINE summary (max 100 characters) of what the client was looking for and the outcome of the call.
            Focus on property type, location, client needs, and whether an appointment was scheduled.
            
            TRANSCRIPT:
            {formatted_transcript}
            
            ONE-LINE SUMMARY:
            """
            
            response = openai_client.chat.completions.create(
                model="gpt-4o-2024-11-20",
                messages=[
                    {"role": "system", "content": "You create brief, informative one-line summaries of real estate sales calls."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=100,
                temperature=0.3
            )
            
            # Extract the summary from the response
            summary = response.choices[0].message.content.strip()
            
            # Ensure summary is truly one line and not too long
            summary = summary.replace("\n", " ")
            if len(summary) > 100:
                summary = summary[:97] + "..."
                
            logger.info(f"Generated call summary: {summary}")
            return summary
            
        except Exception as e:
            logger.error(f"Error generating call summary: {e}")
            import traceback
            logger.error(f"Summary generation traceback: {traceback.format_exc()}")
            return f"Summary generation failed: {str(e)[:50]}"
    
    async def finalize(self) -> Dict[str, Any]:
        """Finalize metrics calculation, generate summary and analyze sentiment, then return the data."""
        if self.is_finalized:
            return self.metrics.to_dict()
            
        end_time = datetime.datetime.now()
        self.metrics.duration = (end_time - self.start_time).total_seconds()
        
        # Generate a one-line summary of the call
        self.metrics.summary = await self.generate_call_summary()
        logger.info(f"Call summary: {self.metrics.summary}")
        
        # Analyze sentiment to determine lead interest level
        self.metrics.sentiment = await self.analyze_sentiment()
        interest_level = {
            -1: "Analysis failed",
            0: "Not interested",
            1: "Low interest",
            2: "Slight interest", 
            3: "Moderate interest",
            4: "Very interested",
            5: "Highly interested"
        }.get(self.metrics.sentiment, "Unknown")
        logger.info(f"Lead interest level: {self.metrics.sentiment}/5 - {interest_level}")
        
        # Ensure there's at least some cost if we had conversation but no metrics
        if self.metrics.callCost == 0.0 and len(self.metrics.transcript) > 1:
            # Estimate based on transcript length and typical costs
            total_text_length = sum(len(msg.get("content", "")) for msg in self.metrics.transcript)
            
            # Rough estimates:
            # - Each character is ~0.25 tokens
            # - 70% of tokens are prompt, 30% are completion
            estimated_tokens = total_text_length / 4
            estimated_prompt_tokens = estimated_tokens * 0.7
            estimated_completion_tokens = estimated_tokens * 0.3
            
            # Update token counts
            self.metrics.promptTokens = int(estimated_prompt_tokens)
            self.metrics.completionTokens = int(estimated_completion_tokens)
            
            # Calculate LLM cost
            estimated_llm_cost = (estimated_prompt_tokens * 0.000005) + (estimated_completion_tokens * 0.000015)
            self.metrics.llmCost = estimated_llm_cost
            
            # Estimate STT/TTS based on call duration and typical 50% speech ratio
            estimated_speech_seconds = self.metrics.duration * 0.5
            self.metrics.sttDurationSeconds = estimated_speech_seconds / 2  # Assume user spoke half the time
            self.metrics.ttsDurationSeconds = estimated_speech_seconds / 2  # Assume agent spoke half the time
            
            # Calculate STT/TTS costs
            stt_minutes = self.metrics.sttDurationSeconds / 60.0
            tts_minutes = self.metrics.ttsDurationSeconds / 60.0
            self.metrics.sttCost = stt_minutes * 0.0139
            self.metrics.ttsCost = tts_minutes * 0.006
            
            # Update total cost
            self._update_total_cost()
            
            logger.info(f"No metrics available, estimated cost: ${self.metrics.callCost:.6f}")
            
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
            
            # Validate all data is properly formatted
            for key, value in record.items():
                if isinstance(value, (dict, list)):
                    logger.warning(f"Field {key} contains a complex type that should be JSON string. Fixing...")
                    record[key] = json.dumps(value)
            
            # Insert into the 'call_metrics' table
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
                
                # Check for error property and log it
                if hasattr(response, 'error'):
                    logger.error(f"Error from Supabase: {response.error}")
                
                # Try logging the raw response
                try:
                    if hasattr(response, '_raw'):
                        logger.error(f"Raw response: {response._raw}")
                    else:
                        logger.error(f"Response dir: {dir(response)}")
                except:
                    pass
                    
                return False
                
        except Exception as e:
            logger.error(f"Error sending metrics to Supabase: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            return False

    def save_to_file(self, filename: Optional[str] = None) -> str:
        """Save metrics to a JSON file in EndMetrics folder and return the filename."""
        if not self.is_finalized:
            # We can't await here, so just use the metrics as they are
            if not self.metrics.summary:
                self.metrics.summary = "No summary generated (synchronous save)"
            if self.metrics.sentiment == -1:
                self.metrics.sentiment = -1  # Sentiment not analyzed
            self.is_finalized = True
            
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

    async def analyze_sentiment(self) -> int:
        """
        Analyze the conversation transcript to determine the caller's level of interest on a 0-5 scale.
        Also checks if an appointment was booked based on the transcript content.
        
        Scale:
        0 - Not interested: Clear rejection, changed mind
        1 - Low interest: Just looking, not sure yet
        2 - Slight interest: Just checking prices, might be interested later
        3 - Moderate interest: Considering it, requesting more details
        4 - Very interested: Likes property, asking about moving in
        5 - Highly interested: Ready to buy, asking where to sign, needs it ASAP
        
        Returns:
            int: Interest level score from 0-5 (-1 if analysis fails)
        """
        if not self.metrics.transcript or len(self.metrics.transcript) < 2:
            logger.warning("Not enough conversation to analyze sentiment")
            return -1
            
        try:
            # First, check for appointment booking based on transcript analysis
            # This is a backup in case the book_appointment function wasn't used
            formatted_transcript = self.metrics.dialogueTranscript.lower()
            
            # Check for appointment booking indicators in the transcript
            appointment_indicators = [
                "appointment booking link sent",
                "scheduled a viewing", 
                "scheduled an appointment",
                "booked a viewing",
                "booking link sent",
                "appointment confirmed", 
                "viewing confirmed",
                "email has been sent with appointment details",
                "scheduled for you to view"
            ]
            
            for indicator in appointment_indicators:
                if indicator.lower() in formatted_transcript:
                    logger.info(f"Appointment booking detected in transcript: '{indicator}'")
                    self.set_appointment_booked(True)
                    break
            
            # Create a formatted version of the dialogue transcript for the model
            formatted_transcript = self.metrics.dialogueTranscript
            
            # Use OpenAI to analyze sentiment
            import openai as openai_client
            
            # Configure the OpenAI client
            openai_client.api_key = os.getenv("OPENAI_API_KEY")
            
            # Check if API key is available
            if not openai_client.api_key:
                logger.error("OPENAI_API_KEY environment variable is not set. Cannot analyze sentiment.")
                return -1
            
            prompt = f"""
            Below is a transcript of a conversation between a real estate agent named Kemisola and a potential client.
            Analyze the client's level of interest and qualify the lead on a scale of 0-5.
            
            Interest Level Scale:
            0 - Not Interested: Clear rejection, changed their mind, explicitly not interested
            1 - Low Interest: "Just looking", "not sure yet", browsing without commitment
            2 - Slight Interest: Checking prices, might be interested later, non-committal
            3 - Moderate Interest: Considering it, requesting more details, comparing options
            4 - Very Interested: Likes property, asking about moving in dates, logistics
            5 - Highly Interested: Ready to buy, asking where to sign, needs it ASAP, urgent tone
            
            TRANSCRIPT:
            {formatted_transcript}
            
            Based solely on the client's language and responses in the transcript, provide a single number (0-5) 
            representing their interest level. Do not add any explanation or other text, just the number.
            """
            
            response = openai_client.chat.completions.create(
                model="gpt-4o-2024-11-20",
                messages=[
                    {"role": "system", "content": "You analyze real estate sales conversations and rate customer interest levels from 0-5 based solely on their language and requests."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=10,
                temperature=0.1
            )
            
            # Extract the sentiment score from the response
            sentiment_text = response.choices[0].message.content.strip()
            
            # Extract just the number from the response
            import re
            match = re.search(r'[0-5]', sentiment_text)
            if match:
                sentiment = int(match.group(0))
                logger.info(f"Lead interest level: {sentiment}/5")
                return sentiment
            else:
                logger.warning(f"Could not extract interest level from: '{sentiment_text}'")
                return -1
            
        except Exception as e:
            logger.error(f"Error analyzing sentiment: {e}")
            import traceback
            logger.error(f"Sentiment analysis traceback: {traceback.format_exc()}")
            return -1

    def set_appointment_booked(self, booked: bool = True) -> None:
        """Mark whether an appointment was booked during this call."""
        self.metrics.appointmentBooked = booked
        logger.info(f"Appointment booked: {booked}")
        
        # Save metrics after update
        self._save_intermediate_metrics()

def save_metrics_on_exit():
    """Exit handler to save metrics before shutting down"""
    if global_metrics_collector and not global_metrics_collector.is_finalized:
        try:
            logger.info("Application exiting - saving final metrics...")
            # Since we can't await in a synchronous function, we'll have to finalize without the summary and sentiment
            global_metrics_collector.metrics.summary = "Call ended abruptly - no summary generated"
            global_metrics_collector.metrics.sentiment = -1  # Unable to analyze in sync context
            global_metrics_collector.is_finalized = True
            metrics_data = global_metrics_collector.metrics.to_dict()
            metrics_file = global_metrics_collector.save_to_file()
            logger.info(f"Final call metrics saved to {metrics_file}")
            logger.info(f"Call details: type={metrics_data['callType']}, duration={metrics_data['duration']:.2f}s, cost=${metrics_data['callCost']:.6f}")
        except Exception as e:
            logger.error(f"Error saving metrics on exit: {e}")

# Register the exit handler to run when the application exits
atexit.register(save_metrics_on_exit)

class AssistantFunction(agents.llm.FunctionContext):
    """This class defines functions that the assistant will call."""
    @agents.llm.ai_callable(
        description="Called when a user wants to book an appointment. This function sends a booking link to the provided email address and name."
    )
    async def book_appointment(
        self,
        email: Annotated[
            str,
            agents.llm.TypeInfo(
                description="The email address to send the booking link to"
            ),
        ],
        name: Annotated[
            str,
            agents.llm.TypeInfo(
                description="The name of the person booking the appointment"
            ),
        ],
    ):
        # Validate email
        if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
            return "The email address seems incorrect. Please provide a valid one."

        # Webhook call to book the appointment
        try:
            webhook_url = f"{os.getenv('WEBHOOK_URL')}"
            headers = {'Content-Type': 'application/json'}
            data = {'email': email, 'name': name}
            response = requests.post(webhook_url, json=data, headers=headers)
            response.raise_for_status()
            
            # Mark the appointment as booked in the metrics
            # Access the global metrics collector
            if global_metrics_collector:
                global_metrics_collector.set_appointment_booked(True)
                
            return f"Appointment booking link sent to {email}. Please check your email."
        except requests.RequestException as e:
            print(f"Error booking appointment: {e}")
            return "There was an error booking your appointment. Please try again later."
    
    @agents.llm.ai_callable(
        description="Search for properties based on the criteria provided by the caller. Use this function when a caller expresses interest in specific property types, locations, or features."
    )
    async def search_properties(
        self,
        property_type: Annotated[
            Optional[str],
            agents.llm.TypeInfo(
                description="The type of property the caller is interested in (e.g., apartment, house, duplex, penthouse, etc.)"
            ),
        ] = None,
        location: Annotated[
            Optional[str],
            agents.llm.TypeInfo(
                description="The desired location (e.g., Lekki, Victoria Island, Ikoyi, etc.)"
            ),
        ] = None,
        bedrooms: Annotated[
            Optional[int],
            agents.llm.TypeInfo(
                description="The number of bedrooms requested"
            ),
        ] = None,
        min_price: Annotated[
            Optional[int],
            agents.llm.TypeInfo(
                description="The minimum price in Naira"
            ),
        ] = None,
        max_price: Annotated[
            Optional[int],
            agents.llm.TypeInfo(
                description="The maximum price in Naira"
            ),
        ] = None,
        features: Annotated[
            Optional[str],
            agents.llm.TypeInfo(
                description="Additional features or amenities mentioned (e.g., swimming pool, gym, waterfront view, etc.)"
            ),
        ] = None,
        property_number: Annotated[
            Optional[int],
            agents.llm.TypeInfo(
                description="The specific property number to get details for (1, 2, or 3)"
            ),
        ] = None,
    ) -> str:
        """
        Searches for properties in the Trieve database that match the caller's criteria and returns matching properties.
        """
        # Import HTML parser at the function level to ensure it's available throughout
        from html.parser import HTMLParser
        
        # Define HTML stripper class for text extraction
        class MLStripper(HTMLParser):
            def __init__(self):
                super().__init__()
                self.reset()
                self.strict = False
                self.convert_charrefs = True
                self.text = []
            
            def handle_data(self, d):
                self.text.append(d)
            
            def get_data(self):
                return ''.join(self.text)
        
        # Helper function to clean output text
        def clean_output_text(text):
            # Remove any remaining markdown characters
            text = re.sub(r'\*\*([^*]+)\*\*', r'\1', text)  # Replace **text** with text
            text = re.sub(r'\*([^*]+)\*', r'\1', text)      # Replace *text* with text
            
            # Remove any leftover asterisks
            text = re.sub(r'\*+', '', text)
            
            # Remove other markdown formatting
            text = re.sub(r'\_\_([^_]+)\_\_', r'\1', text)  # Replace __text__ with text
            text = re.sub(r'\_([^_]+)\_', r'\1', text)      # Replace _text_ with text
            text = re.sub(r'\_+', '', text)                 # Remove any remaining underscores
            
            text = re.sub(r'\~\~([^~]+)\~\~', r'\1', text)  # Replace ~~text~~ with text
            text = re.sub(r'\~+', '', text)                 # Remove any remaining tildes
            
            text = re.sub(r'\`\`\`([^`]+)\`\`\`', r'\1', text)  # Replace ```text``` with text
            text = re.sub(r'\`([^`]+)\`', r'\1', text)          # Replace `text` with text
            text = re.sub(r'\`+', '', text)                     # Remove any remaining backticks
            
            # Replace multiple spaces with single space
            text = re.sub(r'\s+', ' ', text)
            
            # Clean up quotation marks
            text = text.replace('\"\"', '')
            text = text.replace('""', '')
            
            # Replace multiple newlines with double newline
            text = re.sub(r'\n{3,}', '\n\n', text)
            
            return text.strip()
        
        # Build the search query for Trieve
        search_query = ""
        if property_type:
            search_query += f"{property_type} "
        if location:
            search_query += f"in {location} "
        if bedrooms:
            search_query += f"{bedrooms} bedroom "
        if features:
            search_query += f"with {features} "
        if min_price and max_price:
            search_query += f"price between {min_price} and {max_price} naira "
        elif max_price:
            search_query += f"price below {max_price} naira "
        elif min_price:
            search_query += f"price above {min_price} naira "
        
        if not search_query.strip():
            search_query = "luxury property"  # Default search if no criteria provided
        
        try:
            # Call Trieve API to get property data
            api_key = os.environ.get('TRIEVE_API_KEY')
            dataset_id = os.environ.get('TRIEVE_DATASET_ID')
            
            if not api_key or not dataset_id:
                return "I'm unable to search for properties at the moment due to missing API configuration. Please contact our support team."
            
            headers = {
                "TR-Dataset": dataset_id,
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            }
            
            payload = {
                "query": search_query,
                "search_type": "hybrid",
                "page": 1,
                "page_size": 3,
                "highlight_results": True,
                "highlight_delimiters": ["<mark>", "</mark>"]
            }
            
            async with aiohttp.ClientSession() as session:
                # Log the request details
                print(f"Trieve API Request: URL=https://api.trieve.ai/api/chunk/search")
                print(f"Trieve API Request: Headers={headers}")
                print(f"Trieve API Request: Payload={payload}")
                
                try:
                    async with session.post(
                        "https://api.trieve.ai/api/chunk/search", 
                        headers=headers, 
                        json=payload
                    ) as response:
                        print(f"Trieve API Response Status: {response.status}")
                        
                        # Log the raw response text
                        response_text = await response.text()
                        print(f"Trieve API Response Text: {response_text}")
                        
                        if response.status == 200:
                            try:
                                result = json.loads(response_text)
                                properties = result.get("chunks", [])
                                print(f"Trieve API Chunks Count: {len(properties)}")
                                
                                # Print the structure of the first property if available for debugging
                                if properties and len(properties) > 0:
                                    print(f"First property structure: {json.dumps(properties[0], indent=2)}")
                                
                                if not properties:
                                    return "I couldn't find any properties matching your criteria. Would you like to try a different search?"
                                
                                # Extract property information from the API response
                                extracted_properties = []
                                
                                for i, prop in enumerate(properties, 1):
                                    # Get the HTML content
                                    chunk_data = prop.get("chunk", {})
                                    content = chunk_data.get("chunk_html", "")
                                    
                                    # Strip HTML tags to get clean text
                                    stripper = MLStripper()
                                    stripper.feed(content)
                                    clean_text = stripper.get_data().strip()
                                    
                                    # Remove markdown formatting characters or escape them
                                    clean_text = re.sub(r'\*\*(.+?)\*\*', r'\1', clean_text)  # Replace **text** with text
                                    clean_text = re.sub(r'\*(.+?)\*', r'\1', clean_text)      # Replace *text* with text
                                    clean_text = re.sub(r'\_\_(.+?)\_\_', r'\1', clean_text)  # Replace __text__ with text
                                    clean_text = re.sub(r'\_(.+?)\_', r'\1', clean_text)      # Replace _text_ with text
                                    clean_text = re.sub(r'\~\~(.+?)\~\~', r'\1', clean_text)  # Replace ~~text~~ with text
                                    
                                    # Extract property information
                                    property_info = {
                                        "number": i,
                                        "content": clean_text
                                    }
                                    
                                    # Try to extract title/name
                                    if "Title:" in clean_text:
                                        try:
                                            title_line = [line for line in clean_text.split('\n') if line.startswith("Title:")][0]
                                            property_info["name"] = clean_output_text(title_line.replace("Title:", "").strip())
                                        except:
                                            property_info["name"] = f"Property {i}"
                                    elif "<h1>" in content and "</h1>" in content:
                                        try:
                                            property_info["name"] = clean_output_text(content.split("<h1>")[1].split("</h1>")[0].strip())
                                        except:
                                            property_info["name"] = f"Property {i}"
                                    else:
                                        property_info["name"] = f"Property {i}"
                                    
                                    # Extract location
                                    locations = ["Lekki", "Victoria Island", "Ikoyi", "Banana Island", "Lagos", "Ikeja", "Ajah", "Abuja"]
                                    for loc in locations:
                                        if loc in clean_text:
                                            property_info["location"] = loc
                                            break
                                    if "location" not in property_info:
                                        property_info["location"] = location if location else "Nigeria"
                                    
                                    # Extract price if present
                                    price_patterns = [
                                        r"N(\d+(?:\.\d+)?)\s*million",
                                        r"(\d+(?:\.\d+)?)\s*million\s*naira",
                                        r"rent\s*is\s*N(\d+(?:\.\d+)?)\s*million",
                                        r"priced\s*at\s*N(\d+(?:\.\d+)?)\s*million"
                                    ]
                                    
                                    for pattern in price_patterns:
                                        price_match = re.search(pattern, clean_text, re.IGNORECASE)
                                        if price_match:
                                            try:
                                                price_value = float(price_match.group(1))
                                                property_info["price"] = f"{price_value} million naira"
                                                break
                                            except:
                                                pass
                                    
                                    # Extract bedrooms
                                    bedroom_match = re.search(r'(\d+)[\s-]bedroom', clean_text, re.IGNORECASE)
                                    if bedroom_match:
                                        property_info["bedrooms"] = bedroom_match.group(1)
                                    
                                    # Extract key features
                                    features_list = []
                                    feature_keywords = ["gym", "pool", "swimming", "security", "parking", "garden", "balcony"]
                                    for feature in feature_keywords:
                                        if feature in clean_text.lower():
                                            features_list.append(feature)
                                    
                                    if features_list:
                                        property_info["features"] = ", ".join(features_list)
                                    
                                    # Extract a description
                                    if "Description/Answer:" in clean_text:
                                        try:
                                            description_parts = clean_text.split("Description/Answer:")
                                            if len(description_parts) > 1:
                                                desc_text = description_parts[1].split("Tags:")[0].strip()
                                                # Clean description text of quote marks and other artifacts
                                                desc_text = desc_text.strip('"').strip("'")
                                                desc_text = re.sub(r'^\s*["\']|["\']\s*$', '', desc_text)
                                                property_info["description"] = clean_output_text(desc_text)
                                        except:
                                            pass
                                    
                                    if "description" not in property_info:
                                        # If no specific description section, use the content
                                        clean_content = clean_text[:300] + "..." if len(clean_text) > 300 else clean_text
                                        # Clean description text
                                        clean_content = re.sub(r'^\s*["\']|["\']\s*$', '', clean_content)
                                        property_info["description"] = clean_output_text(clean_content)
                                    
                                    # Ensure all text fields are clean of markdown
                                    for key in property_info:
                                        if isinstance(property_info[key], str) and key != "number":
                                            property_info[key] = clean_output_text(property_info[key])
                                    
                                    extracted_properties.append(property_info)
                                
                                # If a specific property number is requested (1, 2, or 3)
                                if property_number is not None and 1 <= property_number <= len(extracted_properties):
                                    selected_property = extracted_properties[property_number - 1]
                                    
                                    # Format detailed property information
                                    details = []
                                    details.append(f"Property {property_number}: {selected_property.get('name', '')}")
                                    details.append(f"Location: {selected_property.get('location', 'Not specified')}")
                                    
                                    if "bedrooms" in selected_property:
                                        details.append(f"Bedrooms: {selected_property['bedrooms']}")
                                    
                                    if "price" in selected_property:
                                        details.append(f"Price: {selected_property['price']}")
                                    
                                    if "features" in selected_property:
                                        details.append(f"Key Features: {selected_property['features']}")
                                    
                                    details.append(f"Description: {selected_property.get('description', 'Not available')}")
                                    
                                    details.append("\nWould you like to schedule a viewing of this property, see details about another property, or discuss financing options?")
                                    
                                    return clean_output_text("\n\n".join(details))
                                
                                # Otherwise, return a summary of all properties
                                intro = f"These are the {len(extracted_properties)} properties that match your criteria:"
                                
                                property_summaries = []
                                for prop in extracted_properties:
                                    # Create a condensed, single-line summary for each property
                                    summary_parts = []
                                    
                                    # Always include the property number and name
                                    summary_parts.append(f"Property {prop['number']}: {prop['name']}")
                                    
                                    # Include essential details in a single line
                                    details = []
                                    if "location" in prop:
                                        details.append(f"in {prop['location']}")
                                    
                                    if "bedrooms" in prop:
                                        details.append(f"{prop['bedrooms']} bedroom")
                                    
                                    if "price" in prop:
                                        details.append(f"for {prop['price']}")
                                    
                                    if details:
                                        summary_parts.append(" - " + ", ".join(details))
                                    
                                    # Add a very brief features mention if available
                                    if "features" in prop:
                                        summary_parts.append(f"(Includes: {prop['features']})")
                                    
                                    # Clean the entire summary before adding it
                                    property_summaries.append(clean_output_text(" ".join(summary_parts)))
                                
                                summaries = "\n\n".join(property_summaries)
                                conclusion = "\nWhich property would you like to know more about?"
                                
                                return clean_output_text(f"{intro}\n\n{summaries}\n\n{conclusion}")
                            except Exception as e:
                                print(f"Error processing Trieve API response: {e}")
                                return "There was an error processing the search results. Please try again later."
                        else:
                            return f"I'm having trouble searching for properties right now. The search service returned status {response.status}. Could you please try again later?"
                except Exception as e:
                    print(f"Error making Trieve API request: {e}")
                    return f"I'm sorry, but I encountered an error while searching for properties: {str(e)}. Please try again with different criteria or contact our support team for assistance."
        except Exception as e:
            print(f"Error searching properties: {e}")
            error_details = f"""
I apologize, but I'm having technical difficulties with our property search system.

Error details: {str(e)}

Here's what we can do:
1. Try searching with different criteria
2. Contact our support team for direct assistance
3. I can take your contact information and have our team follow up with suitable property options

Would you prefer one of these options, or would you like to tell me more about what you're looking for?
"""
            return error_details

async def entrypoint(ctx: JobContext):
    global global_metrics_collector
    
    initial_ctx = llm.ChatContext().append(
        role="system",
        text=INSTRUCTION
    )
    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)
    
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

    # Enhanced STT configuration
    improved_stt = deepgram_stt.STT(
        model="nova-3-general",
        interim_results=True,
        smart_format=True,
        punctuate=True,
        filler_words=True,
        profanity_filter=False,
        language="en-US",
        # Enhanced keyterms for property search and Nigerian names
        keyterms=[
            # People names
            "Kemisola",
            "Oluwaseun",
            "Aderogba",
            "Olumide", 
            "Ayomide",
            "Emeka",
            # Companies and organizations
            "GreenField",
            "Sujimoto",
            # Locations
            "Lekki",
            "Ikoyi",
            "Victoria Island",
            "Lagos",
            "Ikeja",
            "Ajah",
            "Abuja",
            "Banana Island",
            "Surulere",
            # Property types
            "apartment",
            "duplex",
            "penthouse",
            "townhouse",
            "mansion",
            "terrace",
            "bungalow",
            "condominium",
            # Features and amenities
            "waterfront",
            "pool",
            "gym",
            "garden",
            "security",
            "garage",
            "balcony",
            "rooftop",
            "furnished",
            "parking",
            "ensuite",
            # Room types
            "bedroom",
            "bathroom",
            "kitchen",
            "living room",
            # General real estate terms
            "property",
            "real estate",
            "mortgage",
            "financing",
            "viewing",
            "appointment",
            "tour",
            "inspection",
            "million naira",
            "price range",
            # Property numbers and queries
            "property 1",
            "property 2", 
            "property 3",
            "property one",
            "property two",
            "property three",
            "first property",
            "second property",
            "third property",
            "details about",
            "tell me more",
            "more information",
            "more details",
            "I want property 1",
            "I want property 2",
            "I want property 3",
            "show me property 1",
            "show me property 2",
            "show me property 3",
            "tell me about property 1",
            "tell me about property 2",
            "tell me about property 3",
            "which property",
            "select property",
            "choose property",
            "number 1",
            "number 2",
            "number 3",
            "number one",
            "number two", 
            "number three",
            "property number 1",
            "property number 2",
            "property number 3",
            "the first one",
            "the second one",
            "the third one",
        ]
    )

    # Use ElevenLabs TTS implementation instead
    improved_tts = elevenlabs.TTS(
        model="eleven_turbo_v2",
        voice=elevenlabs.Voice(
            id="iehvjLbWf9WSnLRBuTuR",
            name="Nigerian Voice",
            category="Professional Voice Clone",
            settings=elevenlabs.VoiceSettings(
                stability=0.35,           # Reduced stability to allow more expressive speech
                similarity_boost=0.25,    # Increased to maintain voice character while adding expressiveness
                style=0.65,              # Significantly increased to make the voice more enthusiastic and dynamic
                use_speaker_boost=True    # Enabled to help with enthusiasm
            ),
        ),
        api_key=os.getenv("ELEVENLABS_API_KEY"),  # Pass the API key explicitly
    )

    # Enhanced LLM configuration
    improved_llm = openai.LLM(
        model="gpt-4o-2024-11-20",
        temperature=0.4,
    )

    # Create the assistant with improved configuration
    assistant = VoicePipelineAgent(
        vad=silero.VAD.load(),
        stt=improved_stt,
        llm=improved_llm,
        tts=improved_tts,
        chat_ctx=initial_ctx,
        fnc_ctx=AssistantFunction(),
        allow_interruptions=True,
        interrupt_speech_duration=0.3,
        interrupt_min_words=2,
        min_endpointing_delay=0.4,
        max_endpointing_delay=3.0,
        max_nested_fnc_calls=3,  # Increase max nested function calls to 3 to enable deeper nesting of function calls
        preemptive_synthesis=True,
        transcription=AgentTranscriptionOptions(
            agent_transcription_speed=1.1
        ),
        # Removed turn detector as it might not be compatible
    )

    # Add metric collection
    @assistant.on("metrics_collected")
    def on_metrics(metrics_obj):
        # Log metrics for monitoring conversation quality
        print(f"Conversation metrics: {metrics_obj}")
        
        # Collect different types of metrics
        if isinstance(metrics_obj, metrics.LLMMetrics):
            metrics_collector.collect_llm_metrics(metrics_obj)
        elif isinstance(metrics_obj, metrics.STTMetrics):
            metrics_collector.collect_stt_metrics(metrics_obj)
        elif isinstance(metrics_obj, metrics.TTSMetrics):
            metrics_collector.collect_tts_metrics(metrics_obj)

    @assistant.on("user_speech_committed")
    def on_user_speech(message):
        # Extract content safely, handling different message formats
        content = ""
        if hasattr(message, 'content'):
            if isinstance(message.content, str):
                content = message.content
            else:
                content = str(message.content)
        else:
            content = str(message)
            
        # Log user interactions for analysis
        print(f"User said: {content}")
        
        # Add to metrics
        metrics_collector.add_message("user", content)

    @assistant.on("agent_speech_committed")
    def on_agent_speech(message):
        # Extract content safely, handling different message formats
        content = ""
        if hasattr(message, 'content'):
            if isinstance(message.content, str):
                content = message.content
            else:
                content = str(message.content)
        else:
            content = str(message)
            
        # Log agent responses for quality control
        print(f"Agent said: {content}")
        
        # Add to metrics
        metrics_collector.add_message("assistant", content)
    
    # Add function call tracking
    @assistant.on("function_calls_finished")
    def on_function_calls_finished(called_functions):
        for called_func in called_functions:
            if called_func.result is not None:
                # Add function result to transcript
                metrics_collector.add_message("function", str(called_func.result))

    assistant.start(ctx.room)
    try:
        await asyncio.sleep(1)
        
        # Dynamic greeting based on time of day
        current_hour = datetime.datetime.now().hour
        greeting = "Good morning" if 5 <= current_hour < 12 else "Good afternoon" if 12 <= current_hour < 18 else "Good evening"
        greeting_message = f"{greeting}! This is Kemisola from GreenField Real Estate. How can I assist you today?"
        await assistant.say(greeting_message, allow_interruptions=True)
        
        # Add the greeting to metrics
        metrics_collector.add_message("assistant", greeting_message)
        
        # Conversation heartbeat to check if conversation is still flowing
        last_activity_time = time.time()
        
        @assistant.on("user_speech_committed")
        @assistant.on("agent_speech_committed")
        def update_activity(*args):
            nonlocal last_activity_time
            last_activity_time = time.time()
        
        # Fix the Room participants issue - use remote_participants instead
        while len(ctx.room.remote_participants) > 0:
            await asyncio.sleep(10)  # Check every 10 seconds
            
            # If no activity for 60 seconds, prompt the user
            if time.time() - last_activity_time > 60:
                prompt_message = "Are you still there? I'm here if you have any questions about our properties."
                await assistant.say(prompt_message, allow_interruptions=True)
                last_activity_time = time.time()  # Reset timer after prompt
                metrics_collector.add_message("assistant", prompt_message)
                
    except Exception as e:
        logger.error(f"Error in main loop: {e}")
    finally:
        # Finalize and save metrics
        try:
            # Use await here since finalize is now async
            metrics_data = await metrics_collector.finalize()
            metrics_file = metrics_collector.save_to_file(f"call_metrics_{metrics_collector.metrics.sessionId}.json")
            logger.info(f"Call metrics saved to {metrics_file}")
            logger.info(f"Call summary: {metrics_data['summary']}")
            
            # Get interest level description
            interest_level = {
                -1: "Analysis failed",
                0: "Not interested",
                1: "Low interest",
                2: "Slight interest", 
                3: "Moderate interest",
                4: "Very interested",
                5: "Highly interested"
            }.get(metrics_data['sentiment'], "Unknown")
            
            logger.info(f"Lead qualification: {metrics_data['sentiment']}/5 - {interest_level}")
            logger.info(f"Call details: type={metrics_data['callType']}, duration={metrics_data['duration']:.2f}s, cost=${metrics_data['callCost']:.6f}")
            logger.info(f"Detailed costs: LLM=${metrics_data['llmCost']:.6f}, STT=${metrics_data['sttCost']:.6f}, TTS=${metrics_data['ttsCost']:.6f}")
        except Exception as e:
            logger.error(f"Error finalizing metrics: {e}")
            import traceback
            logger.error(f"Metrics finalization traceback: {traceback.format_exc()}")
        
        # Cleanup
        print("Conversation ended, cleaning up resources")
        await assistant.aclose()  # Properly close the assistant

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))