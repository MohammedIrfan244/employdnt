import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/user.model";
import { IUser } from "@/types/user";
import { hashPassword } from "@/lib/password";

export interface RegisterUserParams {
  email: string;
  password: string;
  name?: string;
}

/**
 * Registers a new user with email and hashed password.
 */
export async function registerUser(params: RegisterUserParams): Promise<IUser> {
  await connectDB();

  const email = params.email.toLowerCase().trim();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new Error("An account with this email already exists");
  }

  const passwordHash = hashPassword(params.password);
  const created = await User.create({
    email,
    name: params.name?.trim() || email.split("@")[0],
    passwordHash,
  });

  const plain = created.toObject();
  delete (plain as Partial<IUser>).passwordHash;
  return JSON.parse(JSON.stringify(plain));
}

/**
 * Retrieves user profile by email.
 */
export async function getUserByEmail(email: string): Promise<IUser | null> {
  await connectDB();
  const user = await User.findOne({ email: email.toLowerCase().trim() }).lean();
  return user ? JSON.parse(JSON.stringify(user)) : null;
}

/**
 * Returns the first registered user's email (used when an API key request omits x-user-email).
 */
export async function getPrimaryUserEmail(): Promise<string | null> {
  await connectDB();
  const user = await User.findOne({}, { email: 1 }).sort({ createdAt: 1 }).lean();
  return user?.email || null;
}

/**
 * Disconnects Gmail integration for a user.
 */
export async function disconnectGmail(email: string): Promise<boolean> {
  await connectDB();
  const res = await User.updateOne(
    { email: email.toLowerCase().trim() },
    {
      $set: {
        gmailConnected: false,
        gmailAccessToken: undefined,
        gmailRefreshToken: undefined,
        gmailTokenExpiresAt: undefined,
      },
    }
  );
  return res.modifiedCount > 0;
}

/**
 * Retrieves a valid Gmail access token if stored on the user record.
 */
export async function getValidGmailAccessToken(email: string): Promise<string | null> {
  await connectDB();
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user || !user.gmailConnected) {
    return null;
  }

  const now = Date.now();
  const isExpiringSoon = user.gmailTokenExpiresAt
    ? user.gmailTokenExpiresAt - now < 5 * 60 * 1000
    : true;

  if (user.gmailAccessToken && !isExpiringSoon) {
    return user.gmailAccessToken;
  }

  return null;
}
