import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

function generateShareCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateAnonymousId(): string {
  return 'anon_' + Math.random().toString(36).substr(2, 9);
}

function getRandomSeatPosition(existingPositions: number[]): number {
  const maxSeats = 12; // Maximum seats around the table
  const availablePositions = [];
  
  for (let i = 0; i < maxSeats; i++) {
    if (!existingPositions.includes(i)) {
      availablePositions.push(i);
    }
  }
  
  if (availablePositions.length === 0) {
    return Math.floor(Math.random() * maxSeats);
  }
  
  return availablePositions[Math.floor(Math.random() * availablePositions.length)];
}

export const create = mutation({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if user already has a room with this name
    const existingRoom = await ctx.db
      .query("rooms")
      .withIndex("by_created_by", (q) => q.eq("createdBy", userId))
      .filter((q) => q.eq(q.field("name"), args.name))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (existingRoom) {
      throw new Error("You already have a room with this name");
    }

    const shareCode = generateShareCode();

    const roomId = await ctx.db.insert("rooms", {
      name: args.name,
      createdBy: userId,
      isActive: true,
      currentStoryIndex: 0,
      votingRevealed: false,
      shareCode,
    });

    // Add creator as moderator at position 0
    await ctx.db.insert("participants", {
      roomId,
      userId,
      role: "moderator",
      isOnline: true,
      seatPosition: 0,
    });

    return roomId;
  },
});

export const getByShareCode = query({
  args: {
    shareCode: v.string(),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_share_code", (q) => q.eq("shareCode", args.shareCode))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (!room) {
      return null;
    }

    // Get participant count
    const participants = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();

    const onlineCount = participants.filter(p => p.isOnline).length;

    return {
      ...room,
      participantCount: participants.length,
      onlineCount,
    };
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    // Get all rooms where user is a participant
    const participations = await ctx.db
      .query("participants")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const rooms = await Promise.all(
      participations.map(async (participation) => {
        const room = await ctx.db.get(participation.roomId);
        if (!room || !room.isActive) {
          return null;
        }

        // Get participant count
        const participants = await ctx.db
          .query("participants")
          .withIndex("by_room", (q) => q.eq("roomId", room._id))
          .collect();

        const onlineCount = participants.filter(p => p.isOnline).length;

        return {
          ...room,
          participantCount: participants.length,
          onlineCount,
          userRole: participation.role,
        };
      })
    );

    return rooms.filter(room => room !== null).sort((a, b) => b._creationTime - a._creationTime);
  },
});

export const get = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) {
      return null;
    }

    // Check if user is authenticated
    const userId = await getAuthUserId(ctx);
    if (userId) {
      // Check if authenticated user is participant
      const participant = await ctx.db
        .query("participants")
        .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
        .filter((q) => q.eq(q.field("userId"), userId))
        .first();

      if (participant) {
        return room;
      }
    }

    // If not authenticated or not a participant, return null
    // (anonymous users will access this through a different mechanism)
    return null;
  },
});

export const getForAnonymous = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || !room.isActive) {
      return null;
    }
    return room;
  },
});

export const join = mutation({
  args: {
    roomId: v.id("rooms"),
    nickname: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const room = await ctx.db.get(args.roomId);
    if (!room || !room.isActive) {
      throw new Error("Room not found or inactive");
    }

    // Check if already participant
    const existingParticipant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (existingParticipant) {
      // Update to online and nickname if provided
      const updates: any = { isOnline: true };
      if (args.nickname) {
        updates.nickname = args.nickname;
      }
      await ctx.db.patch(existingParticipant._id, updates);
      return;
    }

    // Get existing seat positions
    const existingParticipants = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const existingPositions = existingParticipants
      .map(p => p.seatPosition)
      .filter(pos => pos !== undefined) as number[];

    const seatPosition = getRandomSeatPosition(existingPositions);

    // Add as participant
    await ctx.db.insert("participants", {
      roomId: args.roomId,
      userId,
      role: "participant",
      isOnline: true,
      nickname: args.nickname,
      seatPosition,
    });
  },
});

export const joinAnonymously = mutation({
  args: {
    shareCode: v.string(),
    nickname: v.string(),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_share_code", (q) => q.eq("shareCode", args.shareCode))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (!room) {
      throw new Error("Room not found");
    }

    const anonymousId = generateAnonymousId();

    // Get existing seat positions
    const existingParticipants = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", room._id))
      .collect();

    const existingPositions = existingParticipants
      .map(p => p.seatPosition)
      .filter(pos => pos !== undefined) as number[];

    const seatPosition = getRandomSeatPosition(existingPositions);

    // Add as anonymous participant
    await ctx.db.insert("participants", {
      roomId: room._id,
      anonymousId,
      role: "participant",
      isOnline: true,
      nickname: args.nickname,
      seatPosition,
    });

    return { roomId: room._id, anonymousId };
  },
});

export const joinByShareCode = mutation({
  args: {
    shareCode: v.string(),
    nickname: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const room = await ctx.db
      .query("rooms")
      .withIndex("by_share_code", (q) => q.eq("shareCode", args.shareCode))
      .filter((q) => q.eq(q.field("isActive"), true))
      .first();

    if (!room) {
      throw new Error("Room not found");
    }

    // Use the existing join logic
    await ctx.runMutation(api.rooms.join, {
      roomId: room._id,
      nickname: args.nickname,
    });

    return room._id;
  },
});

export const updateNickname = mutation({
  args: {
    roomId: v.id("rooms"),
    nickname: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (!participant) {
      throw new Error("Not a participant in this room");
    }

    await ctx.db.patch(participant._id, { nickname: args.nickname });
  },
});

export const updateAnonymousNickname = mutation({
  args: {
    roomId: v.id("rooms"),
    anonymousId: v.string(),
    nickname: v.string(),
  },
  handler: async (ctx, args) => {
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("anonymousId"), args.anonymousId))
      .first();

    if (!participant) {
      throw new Error("Not a participant in this room");
    }

    await ctx.db.patch(participant._id, { nickname: args.nickname });
  },
});

export const getParticipants = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const participants = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const participantsWithUsers = await Promise.all(
      participants.map(async (participant) => {
        let user = null;
        if (participant.userId) {
          user = await ctx.db.get(participant.userId);
        }
        return {
          ...participant,
          user,
        };
      })
    );

    return participantsWithUsers.sort((a, b) => (a.seatPosition || 0) - (b.seatPosition || 0));
  },
});

export const revealVotes = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if user is moderator
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (!participant || participant.role !== "moderator") {
      throw new Error("Only moderators can reveal votes");
    }

    await ctx.db.patch(args.roomId, { votingRevealed: true });
  },
});

export const resetVoting = mutation({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if user is moderator
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (!participant || participant.role !== "moderator") {
      throw new Error("Only moderators can reset voting");
    }

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new Error("Room not found");
    }

    const stories = await ctx.db
      .query("stories")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const currentStory = stories[room.currentStoryIndex];
    if (currentStory) {
      // Clear votes for current story
      const votes = await ctx.db
        .query("votes")
        .withIndex("by_room_and_story", (q) => 
          q.eq("roomId", args.roomId).eq("storyId", currentStory._id)
        )
        .collect();

      for (const vote of votes) {
        await ctx.db.delete(vote._id);
      }
    }

    await ctx.db.patch(args.roomId, { votingRevealed: false });
  },
});
