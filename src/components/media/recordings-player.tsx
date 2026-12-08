"use client";
import { trpcClient } from "@/trpc/client";

import { invalidateQueryAcrossTabs } from "@/lib/invalidate-query";
import { Recording } from "@/types/api";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader, Pause, Play, Volume2 } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { MdAudiotrack } from "react-icons/md";
import { useInView } from "react-intersection-observer";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../ui/empty";
import { Badge } from "../ui/badge";
import { RecordingUpload } from "./recording-upload";

interface AudioState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
}

const DEFAULT_AUDIO_STATE: AudioState = { isPlaying: false, currentTime: 0, duration: 0, volume: 1 };

export function MediaRecordingsPlayer({ mediaId }: { mediaId: number }) {
  const queryClient = useQueryClient();
  const audioRefs = useRef<{ [key: number]: HTMLAudioElement | null }>({});
  const [audioStates, setAudioStates] = useState<{ [key: number]: AudioState }>({});
  const [playingId, setPlayingId] = useState<number | null>(null);
  const listenersSetupRef = useRef<{ [key: number]: boolean }>({});

  const [scrollTrigger, isInView] = useInView();

  const {
    data: audioFiles,
    isLoading,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ["MediaRecordings", mediaId],
    queryFn: async ({ pageParam = 1 }) => {
      return await trpcClient.recordings.list.query({ media_id: mediaId, page: pageParam, per_page: 10 });
    },
    getNextPageParam: (lastPage) => {
      return lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  useEffect(() => {
    if (isInView && hasNextPage && !isLoading) {
      fetchNextPage();
    }
  }, [isInView, hasNextPage, isLoading, fetchNextPage]);


  const setupAudioListeners = (id: number) => {
    if (listenersSetupRef.current[id]) return;

    const audio = audioRefs.current[id];
    if (!audio) return;

    const updateTime = () => {
      setAudioStates((prev) => ({
        ...prev,
        [id]: {
          ...(prev[id] ?? DEFAULT_AUDIO_STATE),
          currentTime: audio.currentTime,
        },
      }));
    };

    const updateDuration = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setAudioStates((prev) => ({
          ...prev,
          [id]: {
            ...(prev[id] ?? DEFAULT_AUDIO_STATE),
            duration: audio.duration,
          },
        }));
      }
    };

    const handleEnded = () => {
      setAudioStates((prev) => ({
        ...prev,
        [id]: { ...(prev[id] ?? DEFAULT_AUDIO_STATE), isPlaying: false },
      }));
      if (playingId) {
        setPlayingId(null);
      }
    };

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("ended", handleEnded);

    listenersSetupRef.current[id] = true;
  };

  const handlePlayPause = async (file: Recording) => {
    const audio = audioRefs.current[file.id];
    if (!audio) return;

    const state = audioStates[file.id] ?? DEFAULT_AUDIO_STATE;

    // If already playing, pause it
    if (state.isPlaying) {
      audio.pause();
      setAudioStates((prev) => ({
        ...prev,
        [file.id]: { ...(prev[file.id] ?? DEFAULT_AUDIO_STATE), isPlaying: false },
      }));
      setPlayingId(null);
      return;
    }

    // Stop any currently playing audio
    if (playingId !== null && playingId !== file.id) {
      const currentAudio = audioRefs.current[playingId];
      if (currentAudio) {
        currentAudio.pause();
        setAudioStates((prev) => ({
          ...prev,
          [playingId]: { ...(prev[playingId] ?? DEFAULT_AUDIO_STATE), isPlaying: false },
        }));
      }
    }

    // Setup listeners when first playing
    setupAudioListeners(file.id);

    // Try to play the audio
    try {
      await audio.play();
      setAudioStates((prev) => ({
        ...prev,
        [file.id]: { ...(prev[file.id] ?? DEFAULT_AUDIO_STATE), isPlaying: true },
      }));
      setPlayingId(file.id);
    } catch (error) {
      console.error("Play error:", error);
    }

    if (!file.is_viewed) {
      try {
        const res = await trpcClient.recordings.markViewed.mutate({ id: file.id });
        if (!res.status) {
          return;
        }
        if (!invalidateQueryAcrossTabs(["MediaRecordings"])) {
          queryClient.invalidateQueries({ queryKey: ["MediaRecordings"] });
        }
      } catch (err) {
        const error = err as Error;
        console.log(error);
      }
    }
  };

  const handleProgressChange = (id: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = Number.parseFloat(e.target.value);
    const audio = audioRefs.current[id];
    if (audio) {
      audio.currentTime = newTime;
    }
  };

  const handleVolumeChange = (id: number, newVolume: number) => {
    const audio = audioRefs.current[id];
    if (audio) {
      audio.volume = newVolume;
    }
    setAudioStates((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? DEFAULT_AUDIO_STATE), volume: newVolume },
    }));
  };

  const handleDownload = async (file: Recording) => {
    if (!file.is_viewed) {
      try {
        const res = await trpcClient.recordings.markViewed.mutate({ id: file.id });
        if (!res.status) {
          return;
        }
        if (!invalidateQueryAcrossTabs(["MediaRecordings"])) {
          queryClient.invalidateQueries({ queryKey: ["MediaRecordings"] });
        }
      } catch (err) {
        const error = err as Error;
        console.log(error);
      }
    }

    const link = document.createElement("a");
    link.href = file.path;
    link.download = file.original_name || "audio-file";
    link.target = "_blank";
    link.click();
  };

  const formatTime = (time: number) => {
    if (!time || isNaN(time)) return "00:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const getProgress = (currentTime: number, duration: number) => {
    if (!duration) return 0;
    return (currentTime / duration) * 100;
  };

  return (
    <>
      <div className="flex items-center justify-between gap-4 pl-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-2xl font-bold text-foreground">Voice Notes</h2>
          <span className="text-sm text-muted-foreground">
            {audioFiles?.pages.flatMap((page) => page.data).length} recording
            {audioFiles?.pages.flatMap((page) => page.data).length !== 1 ? "s" : ""}
          </span>
        </div>
        <RecordingUpload mediaId={mediaId} />
      </div>
      {audioFiles?.pages.flatMap((page) => page.data).length === 0 ? (
        <div className="w-md">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MdAudiotrack />
              </EmptyMedia>
              <EmptyTitle>No data</EmptyTitle>
              <EmptyDescription>No audio data found</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <div className="space-y-6 overflow-auto max-h-[340px] min-h-[120px] my-4 w-md max-w-md">
          {audioFiles?.pages
            .flatMap((page) => page.data)
            .map((file) => {
              const state = audioStates[file.id] ?? DEFAULT_AUDIO_STATE;
              if (!state) return null;

              return (
                <div
                  key={file.id}
                  className={`space-y-2 py-6 pl-5 pr-10 border-b border-secondary last:border-b-0 last:pb-0 ${!file.is_viewed ? "bg-primary/5 border-primary border-2 rounded-lg" : ""}`}
                >
                  {/* Title and Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground gap-2">
                        {file.original_name} {!file.is_viewed ? <Badge className="text-xs">Unplayed</Badge> : null}{" "}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span>{new Date(file.created_at).toLocaleString()}</span>
                        {state.duration > 0 && (
                          <>
                            <span>•</span>
                            <span>{formatTime(state.duration)}</span>
                          </>
                        )}
                        {file.mime_type && (
                          <>
                            <span>•</span>
                            <span className="text-primary font-medium">{file.mime_type}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDownload(file)}
                      className="p-2 hover:bg-secondary rounded-lg transition-colors"
                      title="Download"
                    >
                      <Download className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>

                  {/* Controls Row */}
                  <div className="flex items-center gap-4">
                    {/* Play/Pause Button */}
                    <button
                      onClick={() => handlePlayPause(file)}
                      className="shrink-0 w-10 h-10 rounded-full bg-primary hover:bg-primary/90 text-white flex items-center justify-center transition-colors"
                    >
                      {state.isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
                    </button>

                    {/* Progress Bar and Time */}
                    <div className="flex-1 space-y-1.5">
                      <div className="relative">
                        <input
                          type="range"
                          min="0"
                          max={state.duration || 0}
                          value={state.currentTime}
                          onChange={(e) => handleProgressChange(file.id, e)}
                          className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                          style={{
                            background: state.duration
                              ? `linear-gradient(to right, hsl(var(--primary)) 0%, hsl(var(--primary)) ${getProgress(
                                  state.currentTime,
                                  state.duration,
                                )}%, hsl(var(--secondary)) ${getProgress(
                                  state.currentTime,
                                  state.duration,
                                )}%, hsl(var(--secondary)) 100%)`
                              : undefined,
                          }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">
                          {state.duration > 0 ? formatTime(state.currentTime) : "--:--"}
                        </span>
                        <span className="text-muted-foreground">
                          {state.duration > 0 ? formatTime(state.duration) : "--:--"}
                        </span>
                      </div>
                    </div>

                    {/* Volume Control */}
                    <div className="flex items-center gap-2 shrink-0">
                      <Volume2 className="h-4 w-4 text-muted-foreground" />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={state.volume}
                        onChange={(e) => handleVolumeChange(file.id, Number.parseFloat(e.target.value))}
                        className="w-20 h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                      />
                      <span className="text-xs text-muted-foreground w-8 text-right">
                        {Math.round(state.volume * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* Audio element - preload="none" means nothing loads until play */}
                  <audio
                    ref={(el) => {
                      if (el) audioRefs.current[file.id] = el;
                    }}
                    src={file.path}
                    preload="none"
                  />
                </div>
              );
            })}
          <div className="my-10 text-center text-muted-foreground">
            {hasNextPage && (
              <div className="flex items-center justify-center" ref={scrollTrigger}>
                <Loader className="animate-spin" size={40} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
