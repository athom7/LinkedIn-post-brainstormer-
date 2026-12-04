"use client";

import { useState, useEffect } from "react";
import { angles, type Angle, type SubAngle } from "@/lib/angles";
import {
  DEFAULT_POST_LENGTH,
  MAX_IDEA_LENGTH,
  MAX_VOICE_SAMPLES,
  MAX_VOICE_SAMPLE_LENGTH,
  getPostLength,
  postLengths,
  type PostLength,
} from "@/lib/postOptions";

interface RewriteVersion {
  id: string;
  text: string;
  angleName: string;
  subAngleName?: string;
  length?: PostLength;
  usedVoice?: boolean;
  timestamp: number;
}

// One slot per angle in the side-by-side comparison.
interface CompareResult {
  angleId: string;
  status: "loading" | "done" | "error";
  text?: string;
  error?: string;
}

const emptyVoiceSamples = (): string[] => Array(MAX_VOICE_SAMPLES).fill("");

export default function Home() {
  const [originalText, setOriginalText] = useState("");
  const [currentPost, setCurrentPost] = useState("");
  const [versions, setVersions] = useState<RewriteVersion[]>([]);
  const [selectedAngle, setSelectedAngle] = useState<string | null>(null);
  const [isRewriting, setIsRewriting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [postLength, setPostLength] = useState<PostLength>(DEFAULT_POST_LENGTH);
  const [error, setError] = useState<string | null>(null);
  const [voiceSamples, setVoiceSamples] = useState<string[]>(emptyVoiceSamples);
  const [useVoice, setUseVoice] = useState(true);
  const [compareResults, setCompareResults] = useState<CompareResult[]>([]);

  const isComparing = compareResults.some((r) => r.status === "loading");
  const isBusy = isRewriting || isComparing;

  const filledVoiceSamples = voiceSamples.map((s) => s.trim()).filter(Boolean);
  const voiceActive = useVoice && filledVoiceSamples.length > 0;

  // Load saved data from localStorage on mount
  useEffect(() => {
    const savedOriginalText = localStorage.getItem("linkedin-brainstormer-originalText");
    const savedCurrentPost = localStorage.getItem("linkedin-brainstormer-currentPost");
    const savedVersions = localStorage.getItem("linkedin-brainstormer-versions");
    const savedLength = getPostLength(
      localStorage.getItem("linkedin-brainstormer-postLength")
    );

    if (savedOriginalText) setOriginalText(savedOriginalText);
    if (savedCurrentPost) setCurrentPost(savedCurrentPost);
    if (savedLength) setPostLength(savedLength.id);

    const savedVoiceSamples = localStorage.getItem("linkedin-brainstormer-voiceSamples");
    if (savedVoiceSamples) {
      try {
        const parsed: unknown = JSON.parse(savedVoiceSamples);
        if (Array.isArray(parsed)) {
          const samples = emptyVoiceSamples();
          parsed
            .slice(0, MAX_VOICE_SAMPLES)
            .forEach((sample, i) => {
              if (typeof sample === "string") samples[i] = sample;
            });
          setVoiceSamples(samples);
        }
      } catch (error) {
        console.error("Failed to parse saved example posts:", error);
      }
    }
    if (localStorage.getItem("linkedin-brainstormer-useVoice") === "false") {
      setUseVoice(false);
    }
    const savedCompare = localStorage.getItem("linkedin-brainstormer-compareResults");
    if (savedCompare) {
      try {
        const parsed: unknown = JSON.parse(savedCompare);
        if (Array.isArray(parsed)) {
          setCompareResults(
            parsed.filter(
              (r): r is CompareResult =>
                r &&
                typeof r.angleId === "string" &&
                (r.status === "done" ? typeof r.text === "string" : r.status === "error") &&
                angles.some((a) => a.id === r.angleId)
            )
          );
        }
      } catch (error) {
        console.error("Failed to parse saved comparison:", error);
      }
    }
    if (savedVersions) {
      try {
        setVersions(JSON.parse(savedVersions));
      } catch (error) {
        console.error("Failed to parse saved versions:", error);
      }
    }
  }, []);

  // Save originalText to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("linkedin-brainstormer-originalText", originalText);
  }, [originalText]);

  // Save currentPost to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("linkedin-brainstormer-currentPost", currentPost);
  }, [currentPost]);

  // Save versions to localStorage when they change
  useEffect(() => {
    localStorage.setItem("linkedin-brainstormer-versions", JSON.stringify(versions));
  }, [versions]);

  // Save the chosen post length
  useEffect(() => {
    localStorage.setItem("linkedin-brainstormer-postLength", postLength);
  }, [postLength]);

  // Save your example posts and whether to use them
  useEffect(() => {
    localStorage.setItem("linkedin-brainstormer-voiceSamples", JSON.stringify(voiceSamples));
  }, [voiceSamples]);

  useEffect(() => {
    localStorage.setItem("linkedin-brainstormer-useVoice", String(useVoice));
  }, [useVoice]);

  // Save the side-by-side drafts. A draft still being written when the page
  // closes is saved as failed, so its card comes back with "Try again".
  useEffect(() => {
    localStorage.setItem(
      "linkedin-brainstormer-compareResults",
      JSON.stringify(
        compareResults.map((r) =>
          r.status === "loading"
            ? { ...r, status: "error", error: "Stopped before it was finished." }
            : r
        )
      )
    );
  }, [compareResults]);

  const updateVoiceSample = (index: number, value: string) => {
    setVoiceSamples((prev) => prev.map((s, i) => (i === index ? value : s)));
    if (error) setError(null);
  };

  // Calls the API for one angle and returns the rewritten post.
  const requestRewrite = async (angle: Angle, subAngle?: SubAngle) => {
    const response = await fetch("/api/rewrite", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        originalText,
        angleId: angle.id,
        subAngleId: subAngle?.id,
        length: postLength,
        voiceSamples: voiceActive ? filledVoiceSamples : [],
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new Error(data?.error ?? "Failed to rewrite. Please try again.");
    }

    const { rewrittenText } = await response.json();
    return rewrittenText as string;
  };

  const saveVersion = (text: string, angle: Angle, subAngle?: SubAngle) => {
    const newVersion: RewriteVersion = {
      id: `${angle.id}-${subAngle?.id || "main"}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`,
      text,
      angleName: angle.name,
      subAngleName: subAngle?.name,
      length: postLength,
      usedVoice: voiceActive,
      timestamp: Date.now(),
    };
    setVersions((prev) => [newVersion, ...prev]);
  };

  const handleRewrite = async (
    angle: Angle,
    subAngle?: SubAngle
  ) => {
    if (!originalText.trim()) {
      setError("Please enter your post idea first.");
      return;
    }

    setError(null);
    setIsRewriting(true);
    setSelectedAngle(angle.id);

    try {
      const rewrittenText = await requestRewrite(angle, subAngle);
      setCurrentPost(rewrittenText);
      saveVersion(rewrittenText, angle, subAngle);
    } catch (err) {
      console.error("Error rewriting:", err);
      setError(
        err instanceof Error ? err.message : "Failed to rewrite. Please try again."
      );
    } finally {
      setIsRewriting(false);
    }
  };

  const updateCompareResult = (angleId: string, update: Partial<CompareResult>) => {
    setCompareResults((prev) =>
      prev.map((r) => (r.angleId === angleId ? { ...r, ...update } : r))
    );
  };

  // Writes one draft for one angle in the comparison. Each card fills in
  // as soon as its own draft is ready, and a failure only affects that card.
  const runCompareAngle = async (angle: Angle) => {
    try {
      const text = await requestRewrite(angle);
      updateCompareResult(angle.id, { status: "done", text, error: undefined });
      saveVersion(text, angle);
    } catch (err) {
      console.error(`Error rewriting ${angle.name}:`, err);
      updateCompareResult(angle.id, {
        status: "error",
        error: err instanceof Error ? err.message : "Failed to rewrite.",
      });
    }
  };

  const handleRewriteAll = async () => {
    if (!originalText.trim()) {
      setError("Please enter your post idea first.");
      return;
    }

    setError(null);
    setCompareResults(angles.map((a) => ({ angleId: a.id, status: "loading" })));
    await Promise.all(angles.map((angle) => runCompareAngle(angle)));
  };

  const handleRetryAngle = (angle: Angle) => {
    updateCompareResult(angle.id, { status: "loading", error: undefined });
    runCompareAngle(angle);
  };

  const handleUseDraft = (angleId: string, text: string) => {
    setCurrentPost(text);
    setSelectedAngle(angleId);
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const selectedAngleData = angles.find((a) => a.id === selectedAngle);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-2">
            LinkedIn Post Angle Explorer
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg">
            Explore different angles for your ideas
          </p>
        </header>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Left: Input Area */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <label
                htmlFor="post-idea"
                className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2"
              >
                Your Post Idea
              </label>
              <textarea
                id="post-idea"
                value={originalText}
                onChange={(e) => {
                  setOriginalText(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={MAX_IDEA_LENGTH}
                placeholder="Paste your raw thought or idea here..."
                className="w-full h-64 p-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <div className="mt-1 text-right text-xs text-gray-500 dark:text-gray-400">
                {originalText.length} / {MAX_IDEA_LENGTH}
              </div>

              <div className="mt-4">
                <span
                  id="post-length-label"
                  className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2"
                >
                  Post Length
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="post-length-label"
                  className="grid grid-cols-3 gap-2"
                >
                  {postLengths.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={postLength === option.id}
                      onClick={() => setPostLength(option.id)}
                      disabled={isBusy}
                      className={`p-2 rounded-lg text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        postLength === option.id
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Your Voice */}
            <details className="group/voice bg-white dark:bg-gray-800 rounded-lg shadow-lg">
              <summary className="cursor-pointer list-none p-6 flex justify-between items-center gap-4">
                <div>
                  <div className="text-lg font-semibold text-gray-900 dark:text-white">
                    Your Voice{" "}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                      (optional)
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {filledVoiceSamples.length === 0
                      ? "Add 1-3 of your own posts so rewrites sound like you"
                      : `${filledVoiceSamples.length} example ${
                          filledVoiceSamples.length === 1 ? "post" : "posts"
                        } · ${useVoice ? "in use" : "turned off"}`}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="text-gray-500 dark:text-gray-400 transition-transform group-open/voice:rotate-180"
                >
                  ▾
                </span>
              </summary>
              <div className="px-6 pb-6 space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Paste posts you have written yourself. Claude copies the style
                  (tone, rhythm, how you open and close), not the content.
                </p>
                {voiceSamples.map((sample, i) => (
                  <div key={i}>
                    <label
                      htmlFor={`voice-sample-${i}`}
                      className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1"
                    >
                      Example post {i + 1}
                    </label>
                    <textarea
                      id={`voice-sample-${i}`}
                      value={sample}
                      onChange={(e) => updateVoiceSample(i, e.target.value)}
                      maxLength={MAX_VOICE_SAMPLE_LENGTH}
                      placeholder="Paste one of your earlier LinkedIn posts..."
                      className="w-full h-32 p-3 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                    <div className="text-right text-xs text-gray-500 dark:text-gray-400">
                      {sample.length} / {MAX_VOICE_SAMPLE_LENGTH}
                    </div>
                  </div>
                ))}
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={useVoice}
                    onChange={(e) => setUseVoice(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Use my posts as style reference
                </label>
              </div>
            </details>

            {/* Primary Angles */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Choose an Angle
              </h2>
              <button
                type="button"
                onClick={handleRewriteAll}
                disabled={isBusy}
                className="w-full mb-4 p-4 rounded-lg bg-indigo-600 text-white font-semibold shadow-md hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isComparing
                  ? "Writing all angles..."
                  : `Write all ${angles.length} angles side by side`}
              </button>
              <div className="space-y-2">
                {angles.map((angle) => (
                  <div key={angle.id}>
                    <button
                      onClick={() => handleRewrite(angle)}
                      disabled={isBusy}
                      className={`w-full text-left p-4 rounded-lg transition-all ${
                        selectedAngle === angle.id
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600"
                      } ${isBusy ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <div className="font-semibold">{angle.name}</div>
                      <div
                        className={`text-sm ${
                          selectedAngle === angle.id
                            ? "text-blue-100"
                            : "text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {angle.description}
                      </div>
                    </button>

                    {/* Sub-angles */}
                    {selectedAngle === angle.id && (
                      <div className="mt-2 ml-4 space-y-2">
                        {angle.subAngles.map((subAngle) => (
                          <button
                            key={subAngle.id}
                            onClick={() => handleRewrite(angle, subAngle)}
                            disabled={isBusy}
                            className="w-full text-left p-3 rounded-lg bg-blue-50 dark:bg-gray-600 text-gray-800 dark:text-gray-200 hover:bg-blue-100 dark:hover:bg-gray-500 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {subAngle.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Current Post */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 sticky top-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {isRewriting ? "Rewriting..." : "Current Version"}
                </h2>
                {currentPost && (
                  <button
                    onClick={() => handleCopy(currentPost, "current")}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                  >
                    {copiedId === "current" ? "Copied!" : "Copy"}
                  </button>
                )}
              </div>
              {error && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-lg border border-red-300 bg-red-50 text-red-800 text-sm dark:border-red-700 dark:bg-red-950 dark:text-red-200"
                >
                  {error}
                </div>
              )}
              <div className="min-h-64 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                {isRewriting ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                  </div>
                ) : currentPost ? (
                  <p className="text-gray-900 dark:text-white whitespace-pre-wrap leading-relaxed">
                    {currentPost}
                  </p>
                ) : (
                  <p className="text-gray-400 dark:text-gray-500 italic">
                    Select an angle to see your post rewritten...
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* All angles side by side */}
        {compareResults.length > 0 && (
          <section
            aria-labelledby="compare-heading"
            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8"
          >
            <div className="flex justify-between items-center gap-4 mb-6">
              <h2
                id="compare-heading"
                className="text-2xl font-semibold text-gray-900 dark:text-white"
              >
                All Angles Side by Side
              </h2>
              {!isComparing && (
                <button
                  type="button"
                  onClick={() => setCompareResults([])}
                  className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-flow-col auto-cols-[minmax(220px,1fr)] gap-4 overflow-x-auto snap-x pb-2">
              {compareResults.map((result) => {
                const angle = angles.find((a) => a.id === result.angleId);
                if (!angle) return null;
                const copyId = `compare-${angle.id}`;
                return (
                  <article
                    key={angle.id}
                    aria-busy={result.status === "loading"}
                    className="snap-start flex flex-col bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border-2 border-gray-200 dark:border-gray-600"
                  >
                    <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-3">
                      {angle.name}
                    </h3>
                    <div className="flex-1 mb-4">
                      {result.status === "loading" && (
                        <div className="flex items-center justify-center h-40">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        </div>
                      )}
                      {result.status === "error" && (
                        <div
                          role="alert"
                          className="p-3 rounded-lg border border-red-300 bg-red-50 text-red-800 text-sm dark:border-red-700 dark:bg-red-950 dark:text-red-200"
                        >
                          {result.error}
                        </div>
                      )}
                      {result.status === "done" && (
                        <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed">
                          {result.text}
                        </p>
                      )}
                    </div>
                    {result.status === "done" && result.text && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(result.text!, copyId)}
                          className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                        >
                          {copiedId === copyId ? "Copied!" : "Copy"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUseDraft(angle.id, result.text!)}
                          className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                        >
                          Use this
                        </button>
                      </div>
                    )}
                    {result.status === "error" && (
                      <button
                        type="button"
                        onClick={() => handleRetryAngle(angle)}
                        disabled={isRewriting}
                        className="px-3 py-2 bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors text-sm font-medium disabled:opacity-50"
                      >
                        Try again
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Mosaic Gallery */}
        {versions.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
              All Versions ({versions.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border-2 border-gray-200 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 transition-all cursor-pointer group"
                  onClick={() => setCurrentPost(version.text)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                        {version.angleName}
                      </div>
                      {(version.subAngleName || version.length || version.usedVoice) && (
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          {[
                            version.subAngleName,
                            version.length && getPostLength(version.length)?.label,
                            version.usedVoice && "Your voice",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(version.text, version.id);
                      }}
                      className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      {copiedId === version.id ? "✓" : "Copy"}
                    </button>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-4">
                    {version.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
