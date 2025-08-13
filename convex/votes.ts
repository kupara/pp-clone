import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const cast = mutation({
  args: {
    roomId: v.id("rooms"),
    storyId: v.id("stories"),
    value: v.string(),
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

    // Check if already voted
    const existingVote = await ctx.db
      .query("votes")
      .withIndex("by_user_and_story", (q) => 
        q.eq("userId", userId).eq("storyId", args.storyId)
      )
      .first();

    if (existingVote) {
      await ctx.db.patch(existingVote._id, { value: args.value });
    } else {
      await ctx.db.insert("votes", {
        roomId: args.roomId,
        storyId: args.storyId,
        userId,
        value: args.value,
      });
    }
  },
});

export const castAnonymous = mutation({
  args: {
    roomId: v.id("rooms"),
    storyId: v.id("stories"),
    anonymousId: v.string(),
    value: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if anonymous user is participant
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .filter((q) => q.eq(q.field("anonymousId"), args.anonymousId))
      .first();

    if (!participant) {
      throw new Error("Not a participant in this room");
    }

    // Check if already voted
    const existingVote = await ctx.db
      .query("votes")
      .withIndex("by_anonymous_and_story", (q) => 
        q.eq("anonymousId", args.anonymousId).eq("storyId", args.storyId)
      )
      .first();

    if (existingVote) {
      await ctx.db.patch(existingVote._id, { value: args.value });
    } else {
      await ctx.db.insert("votes", {
        roomId: args.roomId,
        storyId: args.storyId,
        anonymousId: args.anonymousId,
        value: args.value,
      });
    }
  },
});

export const getForStory = query({
  args: {
    roomId: v.id("rooms"),
    storyId: v.id("stories"),
  },
  handler: async (ctx, args) => {
    const votes = await ctx.db
      .query("votes")
      .withIndex("by_room_and_story", (q) => 
        q.eq("roomId", args.roomId).eq("storyId", args.storyId)
      )
      .collect();

    const votesWithUsers = await Promise.all(
      votes.map(async (vote) => {
        let user = null;
        if (vote.userId) {
          user = await ctx.db.get(vote.userId);
        } else if (vote.anonymousId) {
          // Get anonymous participant info
          const participant = await ctx.db
            .query("participants")
            .withIndex("by_anonymous", (q) => q.eq("anonymousId", vote.anonymousId))
            .first();
          if (participant) {
            user = {
              _id: vote.anonymousId,
              name: participant.nickname || "Anonymous",
              email: null,
              image: null,
            };
          }
        }
        return {
          ...vote,
          user,
        };
      })
    );

    return votesWithUsers;
  },
});
