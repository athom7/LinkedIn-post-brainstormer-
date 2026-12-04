// Shared between the page and the API route.

export const MAX_IDEA_LENGTH = 3000;

// Your own earlier posts, used as a style reference.
// 3,000 characters is LinkedIn's own limit for a post.
export const MAX_VOICE_SAMPLES = 3;
export const MAX_VOICE_SAMPLE_LENGTH = 3000;

export type PostLength = "short" | "medium" | "long";

export const postLengths: { id: PostLength; label: string; instruction: string }[] = [
  {
    id: "short",
    label: "Short",
    instruction:
      "Keep it short: 2-3 sentences, roughly 40-70 words. One clear point, no lists.",
  },
  {
    id: "medium",
    label: "Medium",
    instruction:
      "Write a medium-length post: a strong opening line, then 2-3 short paragraphs, roughly 100-170 words in total.",
  },
  {
    id: "long",
    label: "Long",
    instruction:
      "Write a full post: a strong opening line, then 4-6 short paragraphs, roughly 200-300 words, ending with a takeaway or a question to the reader.",
  },
];

export const DEFAULT_POST_LENGTH: PostLength = "medium";

export function getPostLength(id: unknown) {
  return postLengths.find((l) => l.id === id);
}
