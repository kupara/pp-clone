import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  rooms: defineTable({
    name: v.string(),
    createdBy: v.id("users"),
    isActive: v.boolean(),
    currentStoryIndex: v.number(),
    votingRevealed: v.boolean(),
    shareCode: v.optional(v.string()),
  }).index("by_created_by", ["createdBy"])
   .index("by_share_code", ["shareCode"]),

  stories: defineTable({
    roomId: v.id("rooms"),
    title: v.string(),
    description: v.optional(v.string()),
    estimate: v.optional(v.string()),
    order: v.number(),
  }).index("by_room", ["roomId"]),

  votes: defineTable({
    roomId: v.id("rooms"),
    storyId: v.id("stories"),
    userId: v.optional(v.id("users")),
    anonymousId: v.optional(v.string()),
    value: v.string(),
  }).index("by_room_and_story", ["roomId", "storyId"])
   .index("by_user_and_story", ["userId", "storyId"])
   .index("by_anonymous_and_story", ["anonymousId", "storyId"]),

  participants: defineTable({
    roomId: v.id("rooms"),
    userId: v.optional(v.id("users")),
    anonymousId: v.optional(v.string()),
    role: v.union(v.literal("moderator"), v.literal("participant")),
    isOnline: v.boolean(),
    nickname: v.optional(v.string()),
    seatPosition: v.optional(v.number()),
  }).index("by_room", ["roomId"])
   .index("by_user", ["userId"])
   .index("by_anonymous", ["anonymousId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
