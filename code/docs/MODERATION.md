# AI Content Moderation

## Overview

ModConnect uses AI-powered content moderation via Groq API to automatically check all user-generated content before it's posted. The system is designed to be **lenient** and only blocks truly harmful content while allowing free academic expression.

## Features

- **Real-time moderation** - Content is checked before posting
- **Context-aware** - Distinguishes between personal attacks and academic venting
- **User-friendly** - Clear rejection reasons shown to users via toast notifications
- **Fail-open** - If moderation service fails, content is allowed (prevents blocking everything during outages)

## What Gets Blocked

The AI moderator blocks content containing:

- ❌ Hate speech targeting race, religion, gender, sexuality, ethnicity, or nationality
- ❌ Direct threats of violence or harm
- ❌ Personal attacks or name-calling directed at individuals
- ❌ Severe bullying or intimidation
- ❌ Explicit sexual content
- ❌ Spam or scams
- ❌ Insults directed at specific people (e.g., "Professor X is an asshole")
- ❌ Random profanity with no constructive purpose

## What's Allowed

The system allows:

- ✅ Constructive criticism of courses or policies
- ✅ Academic complaints and frustrations
- ✅ Debates and disagreements
- ✅ Venting about coursework using strong language (e.g., "This assignment is brutal")
- ✅ Sarcasm and humor not targeting individuals
- ✅ Negative opinions about courses/content (not people)

## Examples

### ✅ Allowed Content

- "This course is fucking hard" → *Venting about course difficulty*
- "I hate this stupid assignment" → *Frustration about work*
- "Professor Smith's teaching style doesn't work for me" → *Constructive criticism*
- "The workload is brutal this semester" → *Academic complaint*

### ❌ Blocked Content

- "Professor Smith is an asshole" → *Personal attack on individual*
- "You're an idiot" → *Attacking another user*
- "asshole" → *Random profanity with no context*
- "I'll hurt you" → *Threat of violence*

## Technical Implementation

### Components

**Moderation Module**: [`src/lib/moderation.ts`](../src/lib/moderation.ts)
- Uses Groq API with structured JSON output
- Model: `openai/gpt-oss-20b`
- Temperature: 0.3 (for consistency)

**Server Actions**: [`src/lib/actions/forum.actions.ts`](../src/lib/actions/forum.actions.ts)
- Moderation integrated into:
  - `createThread()` - Checks title + content
  - `createComment()` - Checks comment content
  - `updateThread()` - Checks edited title/content
  - `updateComment()` - Checks edited content

### API Flow

```
User submits content
    ↓
Frontend → API Route → Server Action
                           ↓
                      Groq AI Moderation
                           ↓
                    ┌──────┴──────┐
              Approved         Rejected
                    ↓               ↓
            Save to DB    Return error with reason
                    ↓               ↓
            Return success   Display toast with reason
```

### Error Handling

All error handlers have been updated to display moderation rejection reasons:

**Thread creation/edit**:
```typescript
if (!response.ok) {
  const errorData = await response.json()
  toast.error(errorData.error || "Failed to create thread")
}
```

**Comment creation/edit**:
```typescript
if (!response.ok) {
  const errorData = await response.json()
  toast.error(errorData.error || "Failed to post comment")
}
```

## Configuration

### Environment Variables

Add to `.env.local`:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Get your API key from: https://console.groq.com

### Model Selection

The moderation uses `openai/gpt-oss-20b` model. You can change this in [`src/lib/moderation.ts`](../src/lib/moderation.ts):

```typescript
model: "openai/gpt-oss-20b", // Change to another Groq model if needed
```

Available models:
- `openai/gpt-oss-20b` (current)
- `llama-3.3-70b-versatile`
- `mixtral-8x7b-32768`

## Customization

### Adjust Strictness

To make moderation **more strict**, edit the system prompt in [`src/lib/moderation.ts`](../src/lib/moderation.ts) and add more rules to the "BLOCK" section.

To make it **more lenient**, add more examples to the "ALLOW" section.

### Change Temperature

Higher temperature = more variable responses (less consistent)
Lower temperature = more deterministic responses (more consistent)

```typescript
temperature: 0.3, // Adjust between 0-1
```

## Testing

### Manual Testing

Try posting these test cases:

**Should be blocked**:
1. "Professor is an idiot"
2. "You're stupid"
3. Random profanity: "fuck"
4. "I'm going to hurt you"

**Should be allowed**:
1. "This course is really hard"
2. "I hate this assignment"
3. "The professor's teaching style doesn't work for me"
4. "This workload is insane"

### Console Logs

The moderation function logs to console:

```
Using Moderation <content>
{ decision: 'Yes', reason: '', confidence: 0.95 }
```

Or for blocked content:

```
Using Moderation <content>
{ decision: 'No', reason: 'Contains personal attack', confidence: 0.92 }
```

## Monitoring

### Check Moderation Activity

View server logs to see:
- What content is being moderated
- Moderation decisions (Yes/No)
- Confidence scores
- Rejection reasons

### Failed Moderation

If Groq API is down or fails:
```
Moderation error: <error details>
Moderation service failed, allowing content through
```

Content is **allowed** to prevent blocking all posts during outages.

## Future Enhancements

Potential improvements:

1. **Moderation Dashboard** - View flagged content and override decisions
2. **User Appeals** - Allow users to appeal moderation decisions
3. **Learning System** - Fine-tune model based on moderator overrides
4. **Rate Limiting** - Flag users who frequently post blocked content
5. **Content Analysis** - Track common issues to improve guidelines
6. **Multi-language** - Support moderation in multiple languages
7. **Severity Levels** - Soft warnings vs hard blocks

## Troubleshooting

### Content not being moderated

1. Check `GROQ_API_KEY` is set in `.env.local`
2. Verify console logs show "Using Moderation" messages
3. Check Groq API quota/limits at https://console.groq.com

### All content being blocked

1. Check system prompt isn't too strict
2. Verify temperature setting (0.3 recommended)
3. Test with simple, clearly allowed content

### Moderation too slow

1. Moderation adds ~500-1000ms latency per request
2. Consider caching for frequently posted content
3. Use faster models (though may be less accurate)

### False positives

If legitimate content is blocked:
1. Add similar examples to "ALLOW" section in prompt
2. Adjust temperature slightly higher
3. Document patterns for future prompt improvements

## Support

For issues or questions:
- Check Groq documentation: https://console.groq.com/docs
- Review moderation logs in console
- Test with various content examples
- Adjust system prompt as needed

---

**Last Updated**: October 7, 2025
