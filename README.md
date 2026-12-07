# Cribby Real Estate Voice Assistant

## Voice-first Lekki concierge

The home page is a conversation-first accommodation discovery experience. Nneka, the on-screen voice concierge, uses OpenAI GPT-Live over browser WebRTC. She gathers the guest's needs naturally, then a delegated GPT-5.6 Terra backend searches current public accommodation listings and renders sourced matches into the carousel.

### Run it locally

1. Install the JavaScript dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root and add the OpenAI API environment variable:

   ```env
   OPENAI_API_KEY=
   ```

   Supply the value locally. The standard API key is read only by the Next.js server route; the browser never receives it.

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`, select the animated orb, and allow microphone access. Microphone access requires HTTPS in production (localhost is allowed for development).

Describe an area or landmark in Lagos, dates, guests, budget, and anything that matters to you. Nneka searches only after the request is clear enough, and each result links to its original public source. Once results appear, try “next”, “I don’t like this”, “tell me more”, or “I like this one”. Arrow keys and the visible buttons provide the same navigation without voice. Booking and viewing actions intentionally create a request rather than claiming an immediate confirmation.

### Voice architecture

- `POST /api/live/session` keeps `OPENAI_API_KEY` server-side and exchanges the browser's SDP offer with `/v1/live/sessions`.
- `gpt-live-1` owns natural conversation, a warm contemporary Lagos speaking style, moderate backchannels, and interruption behavior. The prompt uses light Nigerian English expressions and adaptive formality while explicitly avoiding forced Pidgin or caricature.
- Responses delegation uses `gpt-5.6-terra` with medium reasoning, built-in `web_search`, and application functions for result rendering and navigation.
- Search results are accepted only when they include an original public source URL. The carousel uses verified listing photos when available, can recover public preview photos from supported listing pages, and opens a multi-photo gallery by button or voice (for example, “show me more pictures”). Missing price, rating, photos, or availability data remains visibly unverified instead of being invented.
- Completed nested function calls update the browser UI, return a verified `function_call_output`, and explicitly continue the delegated response.
- Current UI state is mirrored into the session with `session.thinking.append`; no availability or booking success is invented.

The older Python/LiveKit voice-agent implementation remains in `backend/` for reference.

A sophisticated AI-powered voice assistant designed for real estate sales, featuring natural language processing, speech-to-text, and text-to-speech capabilities. The assistant, named Bella, acts as a Nigerian sales representative for a luxury real estate developer.

## Features

- 🎙️ Real-time voice interaction
- 🤖 Natural language understanding using OpenAI
- 🗣️ High-quality text-to-speech using Spitch
- 🎯 Accurate speech-to-text using Deepgram
- 📝 Automated appointment booking system
- 🔊 Voice activity detection using Silero
- 🤝 Interactive conversation management

## Prerequisites

- Python 3.8+
- pip package manager
- Virtual environment (recommended)
- Required API keys:
  - LiveKit API credentials
  - OpenAI API key
  - Spitch API key
  - Deepgram API key

## Installation

1. Clone the repository:
```bash
git clone [repository-url]
cd cribby-real-estate
```

2. Create and activate a virtual environment:
```bash
python -m venv ai
ai\Scripts\activate  # Windows
source ai/bin/activate  # Unix/MacOS
```

3. Install dependencies:
```bash
pip install -r backend/requirements.txt
```

4. Create a `.env` file in the backend directory with your API credentials:
```env
LIVEKIT_URL="your-livekit-url"
LIVEKIT_API_KEY="your-livekit-api-key"
LIVEKIT_API_SECRET="your-livekit-api-secret"
OPENAI_API_KEY="your-openai-api-key"
WEBHOOK_URL="your-webhook-url"
SPITCH_API_KEY="your-spitch-api-key"
DEEPGRAM_API_KEY="your-deepgram-api-key"
```

## Managing Custom Plugins

### Spitch Plugin Setup
The project uses a custom Spitch plugin for TTS and STT capabilities. The plugin is maintained in two locations:
1. Development version: `backend/plugins/Spitch/`
2. Runtime version: `ai/Lib/site-packages/livekit/plugins/Spitch/`

#### Initial Setup
The plugin is automatically installed during the virtual environment setup. However, if you need to set it up manually:

```bash
# Create necessary directories
mkdir -p ai/Lib/site-packages/livekit/plugins/Spitch

# Copy plugin files
cp backend/plugins/Spitch/spitch.py ai/Lib/site-packages/livekit/plugins/Spitch/
cp backend/plugins/Spitch/__init__.py ai/Lib/site-packages/livekit/plugins/Spitch/
cp backend/plugins/__init__.py ai/Lib/site-packages/livekit/plugins/
```

#### Updating the Plugin
When making changes to the Spitch plugin:

1. Make changes in the development version (`backend/plugins/Spitch/`)
2. Test your changes
3. Update the runtime version:
```bash
# Activate virtual environment first
ai\Scripts\activate  # Windows
source ai/bin/activate  # Unix/MacOS

# Copy updated files to virtual environment
cp backend/plugins/Spitch/spitch.py ai/Lib/site-packages/livekit/plugins/Spitch/
cp backend/plugins/Spitch/__init__.py ai/Lib/site-packages/livekit/plugins/Spitch/
```

#### Plugin Structure
```
backend/plugins/              # Development version
├── Spitch/
│   ├── __init__.py         # Plugin exports
│   └── spitch.py          # Main implementation
└── __init__.py            # Plugin registry

ai/Lib/site-packages/livekit/plugins/  # Runtime version
├── Spitch/
│   ├── __init__.py
│   └── spitch.py
└── __init__.py
```

#### Troubleshooting
If you encounter issues with the plugin:
1. Verify both locations have identical files
2. Check file permissions
3. Ensure virtual environment is activated
4. Confirm all dependencies are installed
5. If needed, recreate the virtual environment:
```bash
deactivate  # If venv is active
rm -rf ai/  # Remove existing venv
python -m venv ai
ai\Scripts\activate  # Windows
pip install -r backend/requirements.txt
# Follow Initial Setup steps above
```

## Project Structure

```
backend/
├── main.py           # Main voice pipeline implementation
├── agents.py         # Alternative multimodal agent implementation
├── prompts.py        # Assistant instructions and prompts
├── requirements.txt  # Project dependencies
└── .env             # Environment variables
```

## Components

### Voice Pipeline Agent (main.py)
- Implements the core voice interaction pipeline
- Handles speech-to-text conversion using Deepgram
- Manages text-to-speech synthesis using Spitch
- Processes natural language using OpenAI
- Handles appointment booking functionality

### Multimodal Agent (agents.py)
- Alternative implementation supporting multiple modalities
- Uses OpenAI's real-time model
- Supports both text and audio interactions

### Assistant Functionality
- Real estate property information
- Appointment scheduling
- Lead information collection
- Property viewing arrangements
- Budget discussion
- Location preferences

## Usage

1. Start the voice assistant:
```bash
python backend/main.py
```

2. Alternative OpenAIreal-time api version:
```bash
python backend/agents.py
```

## Configuration

### Voice Settings
- Sample rate: 48000 Hz
- Channels: Mono (1 channel)
- Voice: Lucy (Spitch TTS)
- Language: English

### Interaction Settings
- Allows interruptions during speech
- Minimum endpointing delay: 0.5s
- Interrupt speech duration: 0.5s
- Zero minimum words for interruption

## API Integration

### LiveKit
- Real-time communication platform
- Handles audio streaming
- Manages room connections

### Deepgram
- Speech-to-text processing
- Model: nova-3
- Features:
  - Interim results
  - Smart formatting
  - Punctuation
  - Filler word detection

### Spitch
- Text-to-speech synthesis
- Voice customization
- Audio processing features

### OpenAI
- Natural language processing
- Conversation management
- Context understanding

## Webhook Integration
- Handles appointment booking requests
- Sends booking links to users
- Manages email notifications

## Error Handling
- Email validation
- API error management
- Audio processing error handling
- Connection error recovery

## Security
- Environment variable protection
- API key management
- Secure webhook handling

## Contributing
[Add contribution guidelines if applicable]

## License
[Add license information]

## Support
[Add support contact information]
