import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic()

const PROMPT = `You are reading a Concept2 rowing ergometer PM5 monitor screen (or similar rowing monitor). Extract the following values from the display. Return ONLY valid JSON, no other text.

{
  "distance_m": <number or null>,
  "time": "<mm:ss.s format or null>",
  "split": "<m:ss.s format, per 500m, or null>",
  "spm": <number or null>,
  "confidence": "high" | "medium" | "low"
}

If you cannot read a value, set it to null. Set confidence based on image clarity and how certain you are about the readings.`

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { image, mediaType = 'image/jpeg' } = body as {
      image: string
      mediaType?: string
    }

    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 256,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
                data: image,
              },
            },
            { type: 'text', text: PROMPT },
          ],
        },
      ],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '{}'

    // Strip markdown fences if Claude wrapped the JSON
    const cleaned = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    const data = JSON.parse(cleaned)

    return NextResponse.json(data)
  } catch (err) {
    console.error('[extract-session]', err)
    return NextResponse.json({ error: 'Extraction failed' }, { status: 500 })
  }
}
