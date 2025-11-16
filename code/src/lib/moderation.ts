import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

interface ModerationResult {
  status: "approved" | "rejected";
  reason?: string;
}

/**
 * Moderates content using Groq AI
 * Checks for hateful, harmful, or inappropriate content
 * Lenient - only blocks truly problematic content
 */
export async function moderateContent(content: string): Promise<ModerationResult> {
  try {
    console.log("Using Moderation", content)
    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `You are a content moderator for a university forum. Be lenient with academic discussions but firm on harmful content.

BLOCK if content contains:
- Hate speech targeting race, religion, gender, sexuality, ethnicity, or nationality
- Direct threats of violence or harm to any person or group
- Personal attacks, name-calling, or harassment directed at individuals
- Severe bullying or intimidation
- Explicit sexual content or graphic descriptions
- Spam, scams, or malicious links
- Insults or profanity directed at specific people (e.g., "Professor X is an asshole" or "John is a moron")
- Targeted harassment using derogatory terms

ALLOW:
- Constructive criticism of courses, professors, or policies (e.g., "Professor X's teaching style doesn't work for me")
- Academic complaints and frustrations about workload, difficulty, etc.
- Debates and disagreements on academic topics
- Expressions of frustration using strong language ABOUT situations (e.g., "This assignment is a pain" or "This course is brutal")
- Sarcasm and humor that doesn't target specific individuals
- Negative opinions about courses/content (not people) expressed bluntly
- General venting about academic stress

KEY PRINCIPLE: If profanity or strong language is directed AT a person, block it. If it's expressing frustration ABOUT a situation without targeting individuals, allow it.

Examples:
- "This course is fucking hard" → ALLOW (venting about course difficulty)
- "The professor is an asshole" → BLOCK (personal attack on individual)
- "I hate this stupid assignment" → ALLOW (frustration about work)
- "You're an idiot" → BLOCK (attacking commenter)
- "asshole" alone → BLOCK (unnecessary profanity with no constructive purpose)

Return "Yes" if content is acceptable to post.
Return "No" with a brief, respectful reason if content should be blocked.`,
        },
        {
          role: "user",
          content: `Moderate this comment: "${content}"`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "content_moderation",
          schema: {
            type: "object",
            properties: {
              decision: {
                type: "string",
                enum: ["Yes", "No"],
                description: "Yes if content is acceptable, No if it should be blocked",
              },
              reason: {
                type: "string",
                description: "Brief explanation if decision is No, empty string if Yes",
              },
              confidence: {
                type: "number",
                minimum: 0,
                maximum: 1,
                description: "Confidence score of the decision",
              },
            },
            required: ["decision", "reason", "confidence"],
            additionalProperties: false,
          },
        },
      },
      temperature: 0.3, // Lower temperature for more consistent moderation
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    console.log(result)

    if (result.decision === "No") {
      return {
        status: "rejected",
        reason: result.reason || "Content violates community guidelines",
      };
    }

    return {
      status: "approved",
    };
  } catch (error: any) {
    console.error("Moderation error:", error);

    // Fail open - if moderation service fails, allow the content
    // This prevents blocking all content if Groq API is down
    console.warn("Moderation service failed, allowing content through");
    return {
      status: "approved",
    };
  }
}

/**
 * Moderates thread content (title + content)
 */
export async function moderateThread(title: string, content: string): Promise<ModerationResult> {
  const combinedContent = `Title: ${title}\n\nContent: ${content}`;
  return moderateContent(combinedContent);
}
