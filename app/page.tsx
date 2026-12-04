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
  starred?: boolean;
  editedAt?: number;
}

// Starred versions first, then newest first within each group.
const sortVersions = (list: RewriteVersion[]): RewriteVersion[] =>
  [...list].sort(
    (a, b) =>
      Number(Boolean(b.starred)) - Number(Boolean(a.starred)) ||
      b.timestamp - a.timestamp
  );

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const updateVoiceSample = (index: number, value: string) => {
    setVoiceSamples((prev) => prev.map((s, i) => (i === index ? value : s)));
    if (error) setError(null);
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

      const newVersion: RewriteVersion = {
        id: `${angle.id}-${subAngle?.id || "main"}-${Date.now()}`,
        text: rewrittenText,
        angleName: angle.name,
        subAngleName: subAngle?.name,
        length: postLength,
        usedVoice: voiceActive,
        timestamp: Date.now(),
      };

      setCurrentPost(rewrittenText);
      setVersions((prev) => [newVersion, ...prev]);
    } catch (err) {
      console.error("Error rewriting:", err);
      setError(
        err instanceof Error ? err.message : "Failed to rewrite. Please try again."
      );
    } finally {
      setIsRewriting(false);
    }
  };

  const toggleStar = (id: string) => {
    setVersions((prev) =>
      prev.map((v) => (v.id === id ? { ...v, starred: !v.starred } : v))
    );
  };

  const startEdit = (version: RewriteVersion) => {
    setEditingId(version.id);
    setEditDraft(version.text);
    setConfirmDeleteId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft("");
  };

  const saveEdit = (version: RewriteVersion) => {
    const text = editDraft.trim();
    if (!text) return;
    setVersions((prev) =>
      prev.map((v) =>
        v.id === version.id ? { ...v, text, editedAt: Date.now() } : v
      )
    );
    // Keep the "Current Version" panel in sync if it shows this version
    if (currentPost === version.text) setCurrentPost(text);
    cancelEdit();
  };

  const deleteVersion = (id: string) => {
    setVersions((prev) => prev.filter((v) => v.id !== id));
    setConfirmDeleteId(null);
    if (editingId === id) cancelEdit();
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

  const sortedVersions = sortVersions(versions);
  const starredCount = versions.filter((v) => v.starred).length;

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
                      disabled={isRewriting}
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
              <div className="space-y-2">
                {angles.map((angle) => (
                  <div key={angle.id}>
                    <button
                      onClick={() => handleRewrite(angle)}
                      disabled={isRewriting}
                      className={`w-full text-left p-4 rounded-lg transition-all ${
                        selectedAngle === angle.id
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-600"
                      } ${isRewriting ? "opacity-50 cursor-not-allowed" : ""}`}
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
                            disabled={isRewriting}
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

        {/* Mosaic Gallery */}
        {versions.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
              All Versions ({versions.length})
              {starredCount > 0 && (
                <span className="ml-2 text-base font-normal text-gray-500 dark:text-gray-400">
                  · {starredCount} starred
                </span>
              )}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedVersions.map((version) => {
                const isEditing = editingId === version.id;
                const isConfirmingDelete = confirmDeleteId === version.id;
                return (
                  <div
                    key={version.id}
                    className={`rounded-lg p-4 border-2 transition-all group flex flex-col ${
                      version.starred
                        ? "bg-amber-50 dark:bg-gray-700 border-amber-300 dark:border-amber-500/60"
                        : "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                    } ${isEditing ? "border-blue-500 dark:border-blue-400" : "hover:border-blue-500 dark:hover:border-blue-400"}`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                          {version.angleName}
                        </div>
                        {(version.subAngleName ||
                          version.length ||
                          version.usedVoice ||
                          version.editedAt) && (
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            {[
                              version.subAngleName,
                              version.length && getPostLength(version.length)?.label,
                              version.usedVoice && "Your voice",
                              version.editedAt && "Edited",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStar(version.id)}
                        aria-pressed={Boolean(version.starred)}
                        aria-label={version.starred ? "Unstar version" : "Star version"}
                        title={version.starred ? "Unstar" : "Star"}
                        className={`text-xl leading-none px-1 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                          version.starred
                            ? "text-amber-500"
                            : "text-gray-300 dark:text-gray-500 hover:text-amber-400"
                        }`}
                      >
                        {version.starred ? "★" : "☆"}
                      </button>
                    </div>

                    {isEditing ? (
                      <div className="flex-1 flex flex-col gap-2">
                        <textarea
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") cancelEdit();
                            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEdit(version);
                          }}
                          autoFocus
                          aria-label="Edit version text"
                          className="w-full min-h-48 p-3 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="px-3 py-1 rounded text-xs font-medium bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(version)}
                            disabled={!editDraft.trim()}
                            className="px-3 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setCurrentPost(version.text)}
                          title="Show as current version"
                          className="flex-1 text-left text-sm text-gray-700 dark:text-gray-300 line-clamp-4 whitespace-pre-wrap focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                        >
                          {version.text}
                        </button>
                        <div className="mt-3 flex justify-end items-center gap-2 text-xs sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                          {isConfirmingDelete ? (
                            <>
                              <span className="text-gray-600 dark:text-gray-300 mr-auto">
                                Delete this version?
                              </span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                              >
                                Keep
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteVersion(version.id)}
                                autoFocus
                                className="px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 transition-colors"
                              >
                                Delete
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(version.id)}
                                className="px-2 py-1 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 transition-colors mr-auto"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(version)}
                                className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopy(version.text, version.id)}
                                className="px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                              >
                                {copiedId === version.id ? "✓ Copied" : "Copy"}
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
