import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { useState, useEffect } from "react";
import { RoomList } from "./components/RoomList";
import { CreateRoom } from "./components/CreateRoom";
import { PlanningRoom } from "./components/PlanningRoom";
import { JoinRoomModal } from "./components/JoinRoomModal";
import { AnonymousRoom } from "./components/AnonymousRoom";

export default function App() {
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [anonymousUser, setAnonymousUser] = useState<{ roomId: string; anonymousId: string } | null>(null);

  useEffect(() => {
    // Check for room share code in URL
    const urlParams = new URLSearchParams(window.location.search);
    const roomCode = urlParams.get('room');
    if (roomCode) {
      setShareCode(roomCode);
      setShowJoinModal(true);
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleJoinFromShare = (roomId: string) => {
    setCurrentRoomId(roomId);
    setShowJoinModal(false);
    setShareCode(null);
  };

  const handleJoinAnonymously = (roomId: string, anonymousId: string) => {
    console.log("Joining anonymously:", { roomId, anonymousId });
    setAnonymousUser({ roomId, anonymousId });
    setShowJoinModal(false);
    setShareCode(null);
  };

  const handleLeaveAnonymousRoom = () => {
    console.log("Leaving anonymous room");
    setAnonymousUser(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold text-primary">Planning Poker</h2>
          {(currentRoomId || anonymousUser) && (
            <button
              onClick={() => {
                setCurrentRoomId(null);
                setAnonymousUser(null);
              }}
              className="text-sm text-gray-600 hover:text-gray-800 underline"
            >
              ← Back to Rooms
            </button>
          )}
        </div>
        {!anonymousUser && <SignOutButton />}
      </header>
      <main className="flex-1 p-4">
        <Content 
          currentRoomId={currentRoomId} 
          setCurrentRoomId={setCurrentRoomId}
          anonymousUser={anonymousUser}
          onLeaveAnonymousRoom={handleLeaveAnonymousRoom}
        />
      </main>
      <Toaster />
      
      {showJoinModal && shareCode && (
        <JoinRoomModal
          shareCode={shareCode}
          onJoin={handleJoinFromShare}
          onJoinAnonymously={handleJoinAnonymously}
          onClose={() => {
            setShowJoinModal(false);
            setShareCode(null);
          }}
        />
      )}
    </div>
  );
}

function Content({ 
  currentRoomId, 
  setCurrentRoomId,
  anonymousUser,
  onLeaveAnonymousRoom
}: { 
  currentRoomId: string | null; 
  setCurrentRoomId: (id: string | null) => void;
  anonymousUser: { roomId: string; anonymousId: string } | null;
  onLeaveAnonymousRoom: () => void;
}) {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  // If user is in anonymous mode, show anonymous room
  if (anonymousUser) {
    return (
      <AnonymousRoom
        roomId={anonymousUser.roomId}
        anonymousId={anonymousUser.anonymousId}
        onLeave={onLeaveAnonymousRoom}
      />
    );
  }

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <Authenticated>
        {currentRoomId ? (
          <PlanningRoom roomId={currentRoomId} />
        ) : (
          <div className="space-y-8">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">Planning Poker</h1>
              <p className="text-xl text-gray-600">
                Collaborative estimation for agile teams
              </p>
            </div>
            <CreateRoom />
            <RoomList onJoinRoom={setCurrentRoomId} />
          </div>
        )}
      </Authenticated>
      <Unauthenticated>
        <div className="max-w-md mx-auto text-center space-y-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Planning Poker</h1>
            <p className="text-xl text-gray-600 mb-8">
              Sign in to start estimating with your team
            </p>
            <p className="text-sm text-gray-500">
              Or join a room anonymously if you have a share code
            </p>
          </div>
          <SignInForm />
        </div>
      </Unauthenticated>
    </div>
  );
}
