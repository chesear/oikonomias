import { getApiKey } from './auth';
import * as FileSystem from 'expo-file-system';

export const CATEGORIES = ['Gas', 'Groceries', 'Eating Out', 'Household', 'Other'];

export async function parseReceiptImage(imageUri) {
  const apiKey = await getApiKey();
  if (!apiKey) throw new Error('No API key found');

  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-opus-4-5',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/jpeg', data: base64 },
          },
          {
            type: 'text',
            text: `Analyze this receipt image and extract the following information.
Respond ONLY with a valid JSON object, no markdown, no explanation.
{
  "vendor": "store or restaurant name",
  "amount": 12.34,
  "date": "YYYY-MM-DD",
  "category": "one of: Gas, Groceries, Eating Out, Household, Other"
}
If you cannot determine a value, use null. For date, use today if not visible.
For category, infer from the vendor type.`,
          },
        ],
      }],
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'API error');
  }

  const data = await response.json();
  const text = data.content[0]?.text || '';
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch {
    throw new Error('Could not parse receipt data from response');
  }
}
