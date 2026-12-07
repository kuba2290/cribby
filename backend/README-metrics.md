# Local Metrics System

This document describes the local metrics collection and analysis system implemented for the LiveKit agent.

## Overview

The local metrics system allows you to:
1. Collect performance metrics from the LiveKit agent
2. Store them locally as JSON files
3. Generate session summaries automatically
4. Save conversation transcripts to text files
5. Analyze and visualize the metrics using a command-line tool

## Components

The metrics system consists of the following components:

1. **Metrics Collection in Agent**: Code in `agents.py` that captures performance metrics
2. **Conversation Logger**: Component that stores conversation transcripts in `conversation_logger.py`
3. **Local Storage System**: Directory structure organized by session ID and metric type
4. **Analysis Tool**: `view_metrics.py` for viewing and analyzing stored metrics

## Metrics Types

The system collects the following types of metrics:

| Type | Description | Key Metrics |
|------|-------------|-------------|
| LLM | Language model performance | Prompt tokens, completion tokens, time to first token, tokens/sec |
| STT | Speech-to-text performance | Processing duration, audio duration |
| TTS | Text-to-speech performance | Character count, processing time |
| EOU | End-of-utterance detection | Detection time, confidence |

## Directory Structure

Metrics are stored in the following structure:

```
metrics/
├── {session_id_1}/
│   ├── session_summary.json
│   ├── llm/
│   │   ├── {timestamp}_llm.json
│   │   └── ...
│   ├── stt/
│   │   ├── {timestamp}_stt.json
│   │   └── ...
│   ├── tts/
│   │   └── ...
│   └── eou/
│       └── ...
├── {session_id_2}/
│   └── ...
└── ...
```

Conversation transcripts are stored separately:

```
conversations/
├── {session_id_1}/
│   └── conversation_20240523_143042.md
├── {session_id_2}/
│   └── conversation_20240524_091533.md
└── ...
```

## Using the Metrics Viewer

The `view_metrics.py` utility allows you to view and analyze stored metrics.

### Prerequisites

The viewer requires the following Python packages:
- `tabulate`
- `matplotlib` (optional, for plotting)

You can install them with:
```
pip install tabulate matplotlib
```

### Basic Usage

To view a list of all sessions:
```
python view_metrics.py
```

To view details of a specific session:
```
python view_metrics.py -s SESSION_ID
```

To generate plots for a session:
```
python view_metrics.py -s SESSION_ID -p
```

### Command Line Options

```
-d, --dir      Path to metrics directory (default: "metrics")
-s, --session  Show details for a specific session ID
-p, --plot     Generate plots for the session
```

## Understanding the Metrics

### Session Summary

Each session generates a summary JSON file with aggregated metrics:

```json
{
  "userId": "user123",
  "duration": 300.5,
  "llmPromptTokens": 1500,
  "llmCompletionTokens": 800,
  "sttAudioDuration": 120.3,
  "ttsCharactersCount": 5000,
  "timestamp": "2023-05-20T15:30:45"
}
```

### Individual Metrics

Each metric is stored as a separate JSON file with detailed information:

#### LLM Metric Example

```json
{
  "type": "llm",
  "data": {
    "timestamp": 1716512345.78,
    "promptTokens": 150,
    "completionTokens": 80,
    "ttft": 0.85,
    "tokensPerSecond": 15.7
  }
}
```

## Conversation Transcripts

The system automatically logs conversations between users and the AI agent. Transcripts are saved in one of three formats:

### Markdown Format (Default)

```markdown
# Conversation Session: 550e8400-e29b-41d4-a716-446655440000

- **Date**: 2024-05-20 15:30:45
- **User ID**: user123
- **Session Metadata**:
  - agent_type: LiveKit Voice Agent
  - start_time: 2024-05-20T15:30:45.123456

## Conversation

_15:31:02_ **User**: Hi, I'm looking for a house in San Francisco.

_15:31:08_ **Agent**: Hello! I'd be happy to help you find a house in San Francisco. Could you tell me more about what you're looking for? What's your budget range and do you have any specific neighborhoods in mind?

_15:31:35_ **User**: I want something in Noe Valley with at least 3 bedrooms.

_15:31:42_ **Agent**: Great choice! Noe Valley is a lovely neighborhood with excellent amenities and...

## Session Summary

- **End Time**: 2024-05-20 15:45:23
- **Duration**: 870.25 seconds
```

### Plain Text Format

```
=== Conversation Session: 550e8400-e29b-41d4-a716-446655440000 ===
Date: 2024-05-20 15:30:45
User ID: user123
Session Metadata:
  agent_type: LiveKit Voice Agent
  start_time: 2024-05-20T15:30:45.123456

--- Conversation ---

[15:31:02] User: Hi, I'm looking for a house in San Francisco.

[15:31:08] Agent: Hello! I'd be happy to help you find a house in San Francisco. Could you tell me more about what you're looking for? What's your budget range and do you have any specific neighborhoods in mind?

[15:31:35] User: I want something in Noe Valley with at least 3 bedrooms.

[15:31:42] Agent: Great choice! Noe Valley is a lovely neighborhood with excellent amenities and...

--- Session Summary ---

End Time: 2024-05-20 15:45:23
Duration: 870.25 seconds
```

### JSON Format

```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": "user123",
  "start_time": "2024-05-20T15:30:45.123456",
  "end_time": "2024-05-20T15:45:23.456789",
  "duration_seconds": 870.25,
  "conversation": [
    {
      "timestamp": "2024-05-20T15:31:02.123456",
      "speaker": "user",
      "message": "Hi, I'm looking for a house in San Francisco.",
      "interrupted": false
    },
    {
      "timestamp": "2024-05-20T15:31:08.789012",
      "speaker": "agent",
      "message": "Hello! I'd be happy to help you find a house in San Francisco. Could you tell me more about what you're looking for? What's your budget range and do you have any specific neighborhoods in mind?",
      "interrupted": false
    }
  ]
}
```

## Implementation Details

### Metrics Collection

The LiveKit agent automatically collects metrics during operation and saves them locally. The metrics collection is transparent and doesn't interfere with normal operation.

### Conversation Logging

The conversation logger captures all user and agent speech, including cases where the agent's speech is interrupted. The system tracks:
- Speaker identity (user or agent)
- Message content
- Timestamps
- Interruption status

To use a different format, modify the `format_type` parameter in the `ConversationLogger` initialization in `agents.py`:
```python
conversation_logger = ConversationLogger(base_dir="conversations", format_type="json")
```

Supported formats:
- `"markdown"` - Formatted Markdown with headers and formatting
- `"plain"` - Simple plain-text format
- `"json"` - Structured JSON format for easy parsing

### Data Storage

All metrics are stored as JSON files, making them easy to inspect, process, and analyze with standard tools. Each session has its own directory to keep data organized.

### Visualization

The metrics viewer can generate visualizations for:
- LLM token usage (prompt vs. completion)
- LLM response times (TTFT)
- STT audio durations

Plots are saved to a `metrics_plots` directory for easy sharing and reference.

## Troubleshooting

**No metrics are being collected**
- Ensure the agent is running
- Check that the metrics directory exists and is writable
- Verify that the agent has completed `entrypoint()` successfully

**Errors viewing metrics**
- Check that you have the required dependencies installed
- Ensure you're providing the correct session ID
- Verify the metrics directory path

**Missing plots**
- Ensure matplotlib is installed
- Check that you have permission to write to the `metrics_plots` directory

**No conversation transcripts**
- Check the `conversations` directory
- Ensure the agent has been properly initialized
- Verify that event handlers for speech events are registered correctly 