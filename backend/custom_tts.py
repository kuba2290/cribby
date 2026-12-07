"""
Custom TTS implementation that works around the LiveKit OpenAI TTS wrapper issue
with the 'instructions' parameter.
"""

from livekit.plugins.openai import tts as openai_tts
from livekit.agents import tts, APIConnectOptions, DEFAULT_API_CONNECT_OPTIONS
import httpx
import openai
import asyncio
from livekit.agents import utils

# Constants from the original implementation
OPENAI_TTS_SAMPLE_RATE = 48000
OPENAI_TTS_CHANNELS = 1

class CustomTTS(tts.TTS):
    """A custom TTS class that fixes the 'instructions' parameter issue."""
    
    def __init__(
        self,
        *,
        model: str = "gpt-4o-mini-tts",
        voice: str = "coral",
        speed: float = 1.0,
        # We'll actually use instructions by prepending them to the text
        instructions: str = None,
        api_key: str = None,
    ):
        # Initialize the parent TTS class correctly
        super().__init__(
            capabilities=tts.TTSCapabilities(
                streaming=False,
            ),
            sample_rate=OPENAI_TTS_SAMPLE_RATE,
            num_channels=OPENAI_TTS_CHANNELS,
        )
        
        # Store the options without instructions in the options object
        # (since it's not directly supported)
        self._opts = openai_tts._TTSOptions(
            model=model,
            voice=voice,
            speed=speed,
            # No instructions in options
            instructions=None,
        )
        
        # Store instructions separately for our use
        self._instructions = instructions
        
        # Create client
        self._client = openai.AsyncClient(
            max_retries=0,
            api_key=api_key,
            http_client=httpx.AsyncClient(
                timeout=httpx.Timeout(connect=15.0, read=5.0, write=5.0, pool=5.0),
                follow_redirects=True,
                limits=httpx.Limits(
                    max_connections=50,
                    max_keepalive_connections=50,
                    keepalive_expiry=120,
                ),
            ),
        )
    
    def synthesize(
        self,
        text: str,
        *,
        conn_options: APIConnectOptions = DEFAULT_API_CONNECT_OPTIONS,
    ) -> "FixedChunkedStream":
        # If we have instructions, prepend them to the text with a separator
        modified_text = text
        if self._instructions:
            # OpenAI models understand this format for voice styling
            modified_text = f"[INSTRUCTIONS: {self._instructions}]\n\n{text}"
        
        # Use our fixed stream class
        return FixedChunkedStream(
            tts=self,
            input_text=modified_text,
            conn_options=conn_options,
            opts=self._opts,
            client=self._client,
        )

class FixedChunkedStream(openai_tts.ChunkedStream):
    """A fixed version of ChunkedStream that doesn't pass the instructions parameter."""
    
    async def _run(self):
        # Create the API call WITHOUT the instructions parameter
        oai_stream = self._client.audio.speech.with_streaming_response.create(
            input=self.input_text,
            model=self._opts.model,
            voice=self._opts.voice,
            response_format="opus",
            speed=self._opts.speed,
            # No instructions parameter here!
            timeout=httpx.Timeout(30, connect=self._conn_options.timeout),
        )

        request_id = utils.shortuuid()
        decoder = utils.codecs.AudioStreamDecoder(
            sample_rate=OPENAI_TTS_SAMPLE_RATE,
            num_channels=OPENAI_TTS_CHANNELS,
        )

        async def _decode_loop():
            try:
                async with oai_stream as stream:
                    async for data in stream.iter_bytes():
                        decoder.push(data)
            finally:
                decoder.end_input()

        # Use asyncio.create_task instead of utils.aio.create_task
        decode_task = asyncio.create_task(_decode_loop())

        try:
            async for frame in decoder:
                if self._event_ch.closed:
                    break
                self._event_ch.send_nowait(
                    tts.SynthesizedAudio(
                        frame=frame,
                        request_id=request_id,
                    )
                )
            await decode_task
        except openai.APITimeoutError:
            raise tts.APITimeoutError()
        except openai.APIStatusError as e:
            raise tts.APIStatusError(
                e.message,
                status_code=e.status_code,
                request_id=e.request_id,
                body=e.body,
            )
        except Exception as e:
            raise tts.APIConnectionError() from e
        finally:
            # Use utilities from asyncio for task cancellation as well
            if not decode_task.done():
                decode_task.cancel()
                try:
                    await decode_task
                except asyncio.CancelledError:
                    pass
            await decoder.aclose() 