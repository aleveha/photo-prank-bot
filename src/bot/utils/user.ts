import type { User } from "grammy/types";

export const userToString = (user: User) => (user.username ? `@${user.username}` : user.first_name);
