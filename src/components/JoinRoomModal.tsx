import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface JoinRoomModalProps {
  shareCode: string;
  onJoin: (roomId: string) => void;
  onJoinAnonymously: (roomId: string, anonymousId: string) => void;
  onClose: () => void;
}

export function JoinRoomModal({ shareCode, onJoin, onJoinAnonymously, onClose }: JoinRoomModalProps) {
  const [nickname, setNickname] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [joinMode, setJoinMode] = useState<"authenticated" | "anonymous">("authenticated");
  
  const room = useQuery(api.rooms.getByShareCode, { shareCode });
  const joinByShareCode = useMutation(api.rooms.joinByShareCode);
  const joinAnonymously = useMutation(api.rooms.joinAnonymously);
  const loggedInUser = useQuery(api.auth.loggedInUser);

  const handleJoin = async () => {
    if (!room) return;
    
    if (!nickname.trim()) {
      toast.error("Please enter a nickname");
      return;
    }

    setIsJoining(true);
    try {
      if (joinMode === "anonymous") {
        const result = await joinAnonymously({ 
          shareCode, 
          nickname: nickname.trim() 
        });
        onJoinAnonymously(result.roomId, result.anonymousId);
      } else {
        const roomId = await joinByShareCode({ 
          shareCode, 
          nickname: nickname.trim() 
        });
        onJoin(roomId);
      }
      onClose();
    } catch (error) {
      toast.error("Failed to join room");
    } finally {
      setIsJoining(false);
    }
  };

  if (room === undefined) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-xl font-semibold mb-4">Room Not Found</h2>
          <p className="text-gray-600 mb-6">
            The room you're trying to join doesn't exist or is no longer active.
          </p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold mb-4">Join Room</h2>
        
        <div className="mb-6">
          <h3 className="font-medium text-gray-900 mb-2">{room.name}</h3>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span>{room.participantCount} participants</span>
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              {room.onlineCount} online
            </span>
          </div>
        </div>

        {/* Join Mode Toggle */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Join Mode
          </label>
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setJoinMode("authenticated")}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
                joinMode === "authenticated"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setJoinMode("anonymous")}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
                joinMode === "anonymous"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Anonymous
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {joinMode === "authenticated" 
              ? "Sign in to join with your account and access all features"
              : "Join anonymously to view stories and vote without an account"
            }
          </p>
        </div>

        {/* Show sign-in prompt for authenticated mode */}
        {joinMode === "authenticated" && !loggedInUser && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              Please sign in to your account to join this room.
            </p>
          </div>
        )}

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
            disabled={isJoining}
          />
          <p className="text-xs text-gray-500 mt-1">
            This will be displayed to other participants
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={isJoining}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleJoin}
            disabled={!nickname.trim() || isJoining || (joinMode === "authenticated" && !loggedInUser)}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {isJoining ? "Joining..." : "Join Room"}
          </button>
        </div>
      </div>
    </div>
  );
}
