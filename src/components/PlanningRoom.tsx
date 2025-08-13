import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { PlanningTable } from "./PlanningTable";

const FIBONACCI_VALUES = ["0", "1", "2", "3", "5", "8", "13", "21", "34", "55", "89", "?"];

export function PlanningRoom({ roomId }: { roomId: string }) {
  const room = useQuery(api.rooms.get, { roomId: roomId as Id<"rooms"> });
  const participants = useQuery(api.rooms.getParticipants, { roomId: roomId as Id<"rooms"> });
  const stories = useQuery(api.stories.list, { roomId: roomId as Id<"rooms"> });
  const loggedInUser = useQuery(api.auth.loggedInUser);
  
  const joinRoom = useMutation(api.rooms.join);
  const updateNickname = useMutation(api.rooms.updateNickname);
  const [hasJoined, setHasJoined] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const [nickname, setNickname] = useState("");

  useEffect(() => {
    if (room && !hasJoined && loggedInUser) {
      const currentParticipant = participants?.find(p => p.userId === loggedInUser._id);
      if (!currentParticipant) {
        setShowNicknameModal(true);
      } else {
        setHasJoined(true);
      }
    }
  }, [room, hasJoined, loggedInUser, participants]);

  const handleJoinWithNickname = async () => {
    if (!nickname.trim()) {
      toast.error("Please enter a nickname");
      return;
    }

    try {
      await joinRoom({ roomId: roomId as Id<"rooms">, nickname: nickname.trim() });
      setHasJoined(true);
      setShowNicknameModal(false);
    } catch (error) {
      toast.error("Failed to join room");
    }
  };

  const copyShareLink = async () => {
    if (!room?.shareCode) {
      toast.error("No share code available for this room");
      return;
    }
    const url = `${window.location.origin}?room=${room.shareCode}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Share link copied to clipboard!");
    } catch (error) {
      toast.error("Failed to copy link");
    }
  };

  if (!room || !participants || !stories || !loggedInUser) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentParticipant = participants.find(p => p.userId === loggedInUser._id);
  const isModerator = currentParticipant?.role === "moderator";
  const currentStory = stories[room.currentStoryIndex];

  if (showNicknameModal) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-xl font-semibold mb-4">Join {room.name}</h2>
          <div className="mb-6">
            <label htmlFor="nickname" className="block text-sm font-medium text-gray-700 mb-2">
              Choose a nickname
            </label>
            <input
              id="nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Enter your nickname..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              maxLength={20}
              onKeyPress={(e) => e.key === 'Enter' && handleJoinWithNickname()}
            />
            <p className="text-xs text-gray-500 mt-1">
              This will be displayed to other participants
            </p>
          </div>
          <button
            onClick={handleJoinWithNickname}
            disabled={!nickname.trim()}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            Join Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Room Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{room.name}</h1>
            <p className="text-gray-600 mt-1">
              {participants.filter(p => p.isOnline).length} participants online
            </p>
          </div>
          <div className="flex items-center gap-3">
            {room.shareCode && (
              <>
                <button
                  onClick={copyShareLink}
                  className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Share
                </button>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Room Code</p>
                  <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">{room.shareCode}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stories Panel */}
        <div className="lg:col-span-1">
          <StoriesPanel 
            roomId={roomId as Id<"rooms">}
            stories={stories}
            currentStoryIndex={room.currentStoryIndex}
            isModerator={isModerator}
          />
        </div>

        {/* Voting Panel */}
        <div className="lg:col-span-2">
          {currentStory ? (
            <VotingPanel
              roomId={roomId as Id<"rooms">}
              story={currentStory}
              room={room}
              participants={participants}
              isModerator={isModerator}
              currentUserId={loggedInUser._id}
            />
          ) : (
            <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
              <p className="text-gray-600">No stories to estimate yet.</p>
              {isModerator && (
                <p className="text-sm text-gray-500 mt-2">Add a story to get started!</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StoriesPanel({ 
  roomId, 
  stories, 
  currentStoryIndex, 
  isModerator 
}: {
  roomId: Id<"rooms">;
  stories: any[];
  currentStoryIndex: number;
  isModerator: boolean;
}) {
  const [newStoryTitle, setNewStoryTitle] = useState("");
  const [newStoryDescription, setNewStoryDescription] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  
  const createStory = useMutation(api.stories.create);
  const setCurrentStory = useMutation(api.stories.setCurrentStory);

  const handleAddStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoryTitle.trim()) return;

    try {
      await createStory({
        roomId,
        title: newStoryTitle.trim(),
        description: newStoryDescription.trim() || undefined,
      });
      setNewStoryTitle("");
      setNewStoryDescription("");
      setShowAddForm(false);
      toast.success("Story added!");
    } catch (error) {
      toast.error("Failed to add story");
    }
  };

  const handleSelectStory = async (index: number) => {
    if (!isModerator) return;
    
    try {
      await setCurrentStory({ roomId, storyIndex: index });
    } catch (error) {
      toast.error("Failed to select story");
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Stories</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
        >
          Add Story
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddStory} className="mb-4 p-4 bg-gray-50 rounded-lg">
          <input
            type="text"
            value={newStoryTitle}
            onChange={(e) => setNewStoryTitle(e.target.value)}
            placeholder="Story title..."
            className="w-full px-3 py-2 border border-gray-300 rounded mb-2"
            required
          />
          <textarea
            value={newStoryDescription}
            onChange={(e) => setNewStoryDescription(e.target.value)}
            placeholder="Description (optional)..."
            className="w-full px-3 py-2 border border-gray-300 rounded mb-2 h-20 resize-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {stories.map((story, index) => (
          <div
            key={story._id}
            onClick={() => handleSelectStory(index)}
            className={`p-3 rounded-lg border cursor-pointer transition-colors ${
              index === currentStoryIndex
                ? "bg-blue-50 border-blue-300"
                : "bg-gray-50 border-gray-200 hover:bg-gray-100"
            } ${!isModerator ? "cursor-default" : ""}`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h3 className="font-medium text-sm">{story.title}</h3>
                {story.description && (
                  <p className="text-xs text-gray-600 mt-1">{story.description}</p>
                )}
              </div>
              {story.estimate && (
                <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                  {story.estimate}
                </span>
              )}
            </div>
          </div>
        ))}
        {stories.length === 0 && (
          <p className="text-gray-500 text-sm text-center py-4">No stories yet</p>
        )}
      </div>
    </div>
  );
}

function VotingPanel({
  roomId,
  story,
  room,
  participants,
  isModerator,
  currentUserId,
}: {
  roomId: Id<"rooms">;
  story: any;
  room: any;
  participants: any[];
  isModerator: boolean;
  currentUserId: Id<"users">;
}) {
  const votes = useQuery(api.votes.getForStory, { roomId, storyId: story._id });
  const castVote = useMutation(api.votes.cast);
  const revealVotes = useMutation(api.rooms.revealVotes);
  const resetVoting = useMutation(api.rooms.resetVoting);
  const setEstimate = useMutation(api.stories.setEstimate);
  
  const [finalEstimate, setFinalEstimate] = useState(story.estimate || "");

  const myVote = votes?.find(v => v.userId === currentUserId);

  const handleVote = async (value: string) => {
    try {
      await castVote({ roomId, storyId: story._id, value });
    } catch (error) {
      toast.error("Failed to cast vote");
    }
  };

  const handleRevealVotes = async () => {
    try {
      await revealVotes({ roomId });
    } catch (error) {
      toast.error("Failed to reveal votes");
    }
  };

  const handleResetVoting = async () => {
    try {
      await resetVoting({ roomId });
    } catch (error) {
      toast.error("Failed to reset voting");
    }
  };

  const handleSetEstimate = async () => {
    if (!finalEstimate.trim()) return;
    
    try {
      await setEstimate({ storyId: story._id, estimate: finalEstimate.trim() });
      toast.success("Estimate saved!");
    } catch (error) {
      toast.error("Failed to save estimate");
    }
  };

  if (!votes) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Current Story */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-xl font-semibold mb-2">{story.title}</h2>
        {story.description && (
          <p className="text-gray-600 mb-4">{story.description}</p>
        )}
        
        {story.estimate && (
          <div className="mb-4">
            <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
              Final Estimate: {story.estimate}
            </span>
          </div>
        )}
      </div>

      {/* Voting Cards */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold mb-4">Cast Your Vote</h3>
        <div className="grid grid-cols-6 gap-3">
          {FIBONACCI_VALUES.map((value) => (
            <button
              key={value}
              onClick={() => handleVote(value)}
              className={`aspect-square flex items-center justify-center text-lg font-bold rounded-lg border-2 transition-colors ${
                myVote?.value === value
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:bg-blue-50"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
        {myVote && (
          <p className="mt-3 text-sm text-green-600">
            You voted: <strong>{myVote.value}</strong>
          </p>
        )}
      </div>

      {/* Planning Table */}
      <PlanningTable
        participants={participants}
        votes={votes || []}
        votingRevealed={room.votingRevealed}
        currentUserId={currentUserId}
      />

      {/* Moderator Controls */}
      {isModerator && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Moderator Controls</h3>
            <div className="flex gap-2">
              {!room.votingRevealed && votes.length > 0 && (
                <button
                  onClick={handleRevealVotes}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                >
                  Reveal Votes
                </button>
              )}
              {room.votingRevealed && (
                <button
                  onClick={handleResetVoting}
                  className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
                >
                  Reset Voting
                </button>
              )}
            </div>
          </div>

          {room.votingRevealed && votes.length > 0 && (
            <div className="pt-4 border-t">
              <div className="flex items-center gap-4 mb-3">
                <span className="text-sm font-medium">All Votes:</span>
                {votes.map((vote, index) => (
                  <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                    {vote.value}
                  </span>
                ))}
              </div>
              
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={finalEstimate}
                  onChange={(e) => setFinalEstimate(e.target.value)}
                  placeholder="Final estimate..."
                  className="px-3 py-2 border border-gray-300 rounded text-sm"
                />
                <button
                  onClick={handleSetEstimate}
                  disabled={!finalEstimate.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm disabled:opacity-50"
                >
                  Set Estimate
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
