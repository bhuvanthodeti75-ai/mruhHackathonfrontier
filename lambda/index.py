"""
NEON GUARDIAN — AWS Lambda Handler
Receives a POST from the game frontend and saves the player name
to DynamoDB table: NeonGuardianPlayers

Deploy:
  - Runtime: Python 3.12
  - Handler: index.lambda_handler
  - IAM role: must have dynamodb:PutItem on NeonGuardianPlayers

DynamoDB schema:
  Table:         NeonGuardianPlayers
  Partition key: playerName  (String)
"""

import json
import boto3
import logging
from datetime import datetime, timezone

logger = logging.getLogger()
logger.setLevel(logging.INFO)

dynamodb = boto3.resource('dynamodb', region_name='eu-north-1')
table = dynamodb.Table('NeonGuardianPlayers')

# ── CORS headers returned on every response ───────────────────────────────────
CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',          # allow browser requests
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
}


def lambda_handler(event, context):
    # ── Handle preflight OPTIONS request (browser CORS check) ─────────────────
    http_method = (
        event.get('requestContext', {})
             .get('http', {})
             .get('method', '')
             .upper()
    )

    if http_method == 'OPTIONS':
        return {'statusCode': 200, 'headers': CORS_HEADERS, 'body': ''}

    # ── Parse body ─────────────────────────────────────────────────────────────
    try:
        body = json.loads(event.get('body') or '{}')
    except json.JSONDecodeError:
        return {
            'statusCode': 400,
            'headers': CORS_HEADERS,
            'body': json.dumps({'error': 'Invalid JSON body.'})
        }

    player_name = (body.get('playerName') or '').strip()[:20]

    if not player_name:
        return {
            'statusCode': 400,
            'headers': CORS_HEADERS,
            'body': json.dumps({'error': 'playerName is required.'})
        }

    # ── Save to DynamoDB ───────────────────────────────────────────────────────
    timestamp = datetime.now(timezone.utc).isoformat()

    try:
        table.put_item(Item={
            'playerName': player_name,
            'joinedAt':   timestamp
        })
        logger.info(f"[DynamoDB] Saved player: {player_name} at {timestamp}")
    except Exception as e:
        logger.error(f"[DynamoDB] Error saving player: {e}")
        return {
            'statusCode': 500,
            'headers': CORS_HEADERS,
            'body': json.dumps({'error': 'Failed to save player name.'})
        }

    return {
        'statusCode': 200,
        'headers': CORS_HEADERS,
        'body': json.dumps({
            'message': 'Player saved successfully.',
            'playerName': player_name,
            'joinedAt': timestamp
        })
    }
