import { Id } from "../../convex/_generated/dataModel";

interface Participant {
  _id: Id<"participants">;
  userId: Id<"users">;
  role: "moderator" | "participant";
  isOnline: boolean;
  nickname?: string;
  seatPosition?: number;
  user?: {
    email?: string;
    name?: string;
  };
}

interface Vote {
  userId: Id<"users">;
  value: string;
}

interface PlanningTableProps {
  participants: Participant[];
  votes: Vote[];
  votingRevealed: boolean;
  currentUserId: Id<"users">;
}

export function PlanningTable({ participants, votes, votingRevealed, currentUserId }: PlanningTableProps) {
  const onlineParticipants = participants.filter(p => p.isOnline);
  
  // Create seats around the table (12 positions)
  const seats = Array.from({ length: 12 }, (_, index) => {
    const participant = onlineParticipants.find(p => p.seatPosition === index);
    return { position: index, participant };
  });

  const getParticipantName = (participant: Participant) => {
    if (participant.nickname) return participant.nickname;
    if (participant.user?.name) return participant.user.name;
    if (participant.user?.email) return participant.user.email.split('@')[0];
    return 'User';
  };

  const getVoteForParticipant = (participant: Participant) => {
    return votes.find(v => v.userId === participant.userId);
  };

  // Calculate position around the rounded rectangle
  const getSeatStyle = (position: number) => {
    const angle = (position / 12) * 2 * Math.PI - Math.PI / 2; // Start from top
    const radiusX = 45; // Horizontal radius percentage
    const radiusY = 35; // Vertical radius percentage
    
    const x = 50 + radiusX * Math.cos(angle);
    const y = 50 + radiusY * Math.sin(angle);
    
    return {
      left: `${x}%`,
      top: `${y}%`,
      transform: 'translate(-50%, -50%)',
    };
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-8">
      <h3 className="text-lg font-semibold mb-6 text-center">Planning Table</h3>
      
      <div className="relative w-full h-96 mx-auto">
        {/* Table surface */}
        <div className="absolute inset-8 bg-gradient-to-br from-amber-100 to-amber-200 rounded-3xl border-4 border-amber-300 shadow-inner">
          <div className="absolute inset-4 bg-amber-50 rounded-2xl opacity-50"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-amber-800 opacity-60">
              <div className="text-2xl font-bold mb-1">Planning Poker</div>
              <div className="text-sm">Table</div>
            </div>
          </div>
        </div>

        {/* Participant seats */}
        {seats.map(({ position, participant }) => (
          <div
            key={position}
            className="absolute"
            style={getSeatStyle(position)}
          >
            {participant ? (
              <div className="flex flex-col items-center">
                <div
                  className={`w-12 h-12 rounded-lg border-2 flex items-center justify-center text-xs font-medium transition-all ${
                    participant.userId === currentUserId
                      ? 'bg-blue-100 border-blue-500 text-blue-700'
                      : participant.role === 'moderator'
                      ? 'bg-purple-100 border-purple-500 text-purple-700'
                      : 'bg-green-100 border-green-500 text-green-700'
                  }`}
                >
                  {(() => {
                    const vote = getVoteForParticipant(participant);
                    if (vote) {
                      return votingRevealed ? (
                        <span className="font-bold text-lg">{vote.value}</span>
                      ) : (
                        <span className="text-green-600 text-lg">✓</span>
                      );
                    }
                    return (
                      <span className="text-gray-400">-</span>
                    );
                  })()}
                </div>
                <div className="mt-2 text-xs font-medium text-center max-w-16 truncate">
                  {getParticipantName(participant)}
                  {participant.role === 'moderator' && (
                    <div className="text-xs bg-purple-100 text-purple-800 px-1 rounded mt-1">
                      MOD
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="w-12 h-12 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 opacity-50"></div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 text-center text-sm text-gray-600">
        {onlineParticipants.length} participants seated at the table
      </div>
    </div>
  );
}
