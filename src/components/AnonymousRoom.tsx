import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

interface AnonymousRoomProps {
  roomId: string;
  anonymousId: string;
  onLeave: () => void;
}

const FIBONACCI_VALUES = ["1", "2", "3", "5", "8", "13", "21", "34", "?"];

export function AnonymousRoom({ roomId, anonymousId, onLeave }: AnonymousRoomProps) {
  const [currentVote, setCurrentVote] = useState<string | null>(null);
  const [showVotes, setShowVotes] = useState(false);

  const room = useQuery(api.rooms.getForAnonymous, { roomId: roomId as Id<"rooms"> });
  const stories = useQuery(api.stories.list, { roomId: roomId as Id<"rooms"> });
  const participants = useQuery(api.rooms.getParticipants, { roomId: roomId as Id<"rooms"> });
  
  // Get current story based on room's currentStoryIndex
  const sortedStories = stories ? [...stories].sort((a, b) => a.order - b.order) : [];
  const currentStory = room && sortedStories.length > 0 
    ? sortedStories[Math.min(room.currentStoryIndex, sortedStories.length - 1)]
    : null;
  
  const votes = useQuery(api.votes.getForStory, { 
    roomId: roomId as Id<"rooms">, 
    storyId: currentStory?._id || "" as Id<"stories">
  });

  const castVote = useMutation(api.votes.castAnonymous);
  const updateNickname = useMutation(api.rooms.updateAnonymousNickname);

  const handleVote = async (value: string) => {
    if (!currentStory) return;
    
    try {
      await castVote({
        roomId: roomId as Id<"rooms">,
        storyId: currentStory._id,
        anonymousId,
        value,
      });
      setCurrentVote(value);
      toast.success("Vote cast successfully!");
    } catch (error) {
      console.error("Vote error:", error);
      toast.error("Failed to cast vote");
    }
  };

  const handleNicknameUpdate = async (newNickname: string) => {
    try {
      await updateNickname({
        roomId: roomId as Id<"rooms">,
        anonymousId,
        nickname: newNickname,
      });
      toast.success("Nickname updated!");
    } catch (error) {
      console.error("Nickname update error:", error);
      toast.error("Failed to update nickname");
    }
  };

  // Debug logging
  useEffect(() => {
    console.log("AnonymousRoom state:", {
      roomId,
      anonymousId,
      room,
      stories,
      participants,
      currentStory,
      votes
    });
  }, [roomId, anonymousId, room, stories, participants, currentStory, votes]);

  if (!stories || !participants || !room) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Planning Poker</h1>
            <p className="text-gray-600">{room.name}</p>
            {room.shareCode && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-sm text-gray-500">Share code:</span>
                <code className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-mono">
                  {room.shareCode}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(room.shareCode!);
                    toast.success("Share code copied!");
                  }}
                  className="text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Copy
                </button>
              </div>
            )}
            <div className="mt-2 flex items-center gap-4">
              <span className={`text-sm px-2 py-1 rounded-full ${
                room.votingRevealed 
                  ? "bg-green-100 text-green-800" 
                  : "bg-yellow-100 text-yellow-800"
              }`}>
                {room.votingRevealed ? "Votes Revealed" : "Voting in Progress"}
              </span>
              <span className="text-sm text-gray-600">
                Story {room.currentStoryIndex + 1} of {sortedStories.length}
              </span>
              <span className="text-sm text-gray-600">
                {participants.length} participants ({participants.filter(p => p.isOnline).length} online)
              </span>
              {currentVote && (
                <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  Your vote: {currentVote}
                </span>
              )}
              <span className="text-sm text-gray-600">
                Nickname: {participants.find(p => p.anonymousId === anonymousId)?.nickname || "Anonymous"}
              </span>
              <span className="text-sm text-gray-600">
                Seat: {(() => {
                  const participant = participants.find(p => p.anonymousId === anonymousId);
                  return participant?.seatPosition !== undefined ? participant.seatPosition + 1 : "?";
                })()}
              </span>
              <span className="text-sm text-gray-600">
                Role: {participants.find(p => p.anonymousId === anonymousId)?.role || "?"}
              </span>
              <span className="text-sm text-gray-600">
                Status: {(() => {
                  const participant = participants.find(p => p.anonymousId === anonymousId);
                  return participant?.isOnline ? "Online" : "Offline";
                })()}
              </span>
              <span className="text-sm text-gray-600">
                Joined: {(() => {
                  const participant = participants.find(p => p.anonymousId === anonymousId);
                  return participant ? new Date(participant._creationTime).toLocaleTimeString() : "?";
                })()}
              </span>
              <span className="text-sm text-gray-600">
                Votes: {votes?.filter(vote => vote.anonymousId === anonymousId).length || 0}
              </span>
              <span className="text-sm text-gray-600">
                Avg: {(() => {
                  const userVotes = votes?.filter(vote => vote.anonymousId === anonymousId) || [];
                  if (userVotes.length === 0) return "0";
                  const numericVotes = userVotes
                    .map(vote => vote.value)
                    .filter(value => value !== "?")
                    .map(value => parseInt(value))
                    .filter(value => !isNaN(value));
                  if (numericVotes.length === 0) return "0";
                  return (numericVotes.reduce((sum, value) => sum + value, 0) / numericVotes.length).toFixed(1);
                })()}
              </span>
              <span className="text-sm text-gray-600">
                Mode: {(() => {
                  const userVotes = votes?.filter(vote => vote.anonymousId === anonymousId) || [];
                  if (userVotes.length === 0) return "0";
                  const voteCounts: Record<string, number> = {};
                  userVotes.forEach(vote => {
                    voteCounts[vote.value] = (voteCounts[vote.value] || 0) + 1;
                  });
                  const maxCount = Math.max(...Object.values(voteCounts));
                  const mostCommon = Object.keys(voteCounts).filter(key => voteCounts[key] === maxCount);
                  return mostCommon.join(", ");
                })()}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right text-sm text-gray-600">
              <p>Anonymous ID: <code className="bg-gray-100 px-2 py-1 rounded text-xs">{anonymousId}</code></p>
              <p>Session: Anonymous</p>
              <button
                onClick={() => {
                  const newNickname = prompt("Enter new nickname:", participants.find(p => p.anonymousId === anonymousId)?.nickname || "");
                  if (newNickname && newNickname.trim()) {
                    handleNicknameUpdate(newNickname.trim());
                  }
                }}
                className="text-xs text-blue-600 hover:text-blue-800 underline"
              >
                Change Nickname
              </button>
            </div>
            <button
              onClick={onLeave}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
            >
              Leave Room
            </button>
          </div>
        </div>
      </div>

      {/* Current Story */}
      {currentStory ? (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Current Story</h2>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900">{currentStory.title}</h3>
            {currentStory.description && (
              <p className="text-blue-800 mt-2">{currentStory.description}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No Stories</h2>
          <p className="text-gray-600">There are no stories in this room yet.</p>
        </div>
      )}

      {/* All Stories */}
      {sortedStories.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">All Stories</h2>
          <div className="space-y-3">
            {sortedStories.map((story, index) => {
              const storyVotes = votes?.filter(vote => vote.storyId === story._id) || [];
              return (
                <div
                  key={story._id}
                  className={`p-4 rounded-lg border-2 ${
                    index === room?.currentStoryIndex
                      ? "bg-blue-50 border-blue-200"
                      : "bg-gray-50 border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">
                        {index + 1}. {story.title}
                      </h3>
                      {story.description && (
                        <p className="text-sm text-gray-600 mt-1">{story.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span>{storyVotes.length} votes</span>
                        {story.estimate && (
                          <span className="bg-gray-100 px-2 py-1 rounded">
                            Final: {story.estimate}
                          </span>
                        )}
                      </div>
                    </div>
                    {index === room?.currentStoryIndex && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full ml-4">
                        Current
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Voting Section */}
      {currentStory && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Cast Your Vote</h2>
          
          {currentVote && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                Your current vote: <span className="font-bold text-lg">{currentVote}</span>
              </p>
              <button
                onClick={() => setCurrentVote(null)}
                className="mt-2 text-xs text-green-600 hover:text-green-800 underline"
              >
                Clear vote
              </button>
            </div>
          )}
          
          <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
            {FIBONACCI_VALUES.map((value) => (
              <button
                key={value}
                onClick={() => handleVote(value)}
                className={`p-4 text-lg font-semibold rounded-lg border-2 transition-colors ${
                  currentVote === value
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:bg-blue-50"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Participants */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Participants</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {participants.map((participant) => (
            <div
              key={participant._id}
              className="text-center p-3 bg-gray-50 rounded-lg"
            >
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                <span className="text-sm font-medium text-blue-600">
                  {participant.nickname?.[0] || "?"}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900">
                {participant.nickname || "Anonymous"}
              </p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <div className={`w-2 h-2 rounded-full ${
                  participant.isOnline ? "bg-green-500" : "bg-gray-400"
                }`}></div>
                <span className="text-xs text-gray-500">
                  {participant.isOnline ? "Online" : "Offline"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Vote Results */}
      {votes && votes.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Vote Results</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {votes.map((vote) => (
              <div
                key={vote._id}
                className="text-center p-3 bg-gray-50 rounded-lg"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <span className="text-lg font-bold text-blue-600">
                    {vote.value}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-900">
                  {vote.user?.name || "Unknown"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vote History */}
      {(() => {
        const userVotes = votes?.filter(vote => vote.anonymousId === anonymousId) || [];
        if (userVotes.length === 0) return null;
        
        return (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Vote History</h2>
            <div className="space-y-3">
              {userVotes.map((vote) => {
                const story = sortedStories.find(s => s._id === vote.storyId);
                return (
                  <div key={vote._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {story?.title || "Unknown Story"}
                      </p>
                      <p className="text-sm text-gray-600">
                        {story?.description || "No description"}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-blue-600">
                        {vote.value}
                      </div>
                      <p className="text-xs text-gray-500">
                        {new Date(vote._creationTime).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
