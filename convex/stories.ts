import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const list = query({
  args: {
    roomId: v.id("rooms"),
  },
  handler: async (ctx, args) => {
    const stories = await ctx.db
      .query("stories")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .order("asc")
      .collect();

    return stories.sort((a, b) => a.order - b.order);
  },
});

export const create = mutation({
  args: {
    roomId: v.id("rooms"),
    title: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Check if user is participant
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (!participant) {
      throw new Error("Not a participant in this room");
    }

    // Get next order
    const stories = await ctx.db
      .query("stories")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const nextOrder = stories.length;

    return await ctx.db.insert("stories", {
      roomId: args.roomId,
      title: args.title,
      description: args.description,
      order: nextOrder,
    });
  },
});

export const setCurrentStory = mutation({
  args: {
    roomId: v.id("rooms"),
    storyIndex: v.number(),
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
      throw new Error("Only moderators can change current story");
    }

    await ctx.db.patch(args.roomId, { 
      currentStoryIndex: args.storyIndex,
      votingRevealed: false,
    });

    // Clear votes for the new story
    const stories = await ctx.db
      .query("stories")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const sortedStories = stories.sort((a, b) => a.order - b.order);
    const currentStory = sortedStories[args.storyIndex];
    
    if (currentStory) {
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
  },
});

export const setEstimate = mutation({
  args: {
    storyId: v.id("stories"),
    estimate: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const story = await ctx.db.get(args.storyId);
    if (!story) {
      throw new Error("Story not found");
    }

    // Check if user is moderator
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", story.roomId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (!participant || participant.role !== "moderator") {
      throw new Error("Only moderators can set estimates");
    }

    await ctx.db.patch(args.storyId, { estimate: args.estimate });
  },
});
