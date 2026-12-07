export type AppErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "POD_NOT_FOUND"
  | "POD_FULL"
  | "ALREADY_MEMBER"
  | "NOT_MEMBER"
  | "OWNER_CANNOT_LEAVE"
  | "NOT_OWNER"
  | "INVALID_OWNER"
  | "INVALID_CREDENTIALS"
  | "EMAIL_TAKEN"
  | "VALIDATION";

export class AppError extends Error {
  code: AppErrorCode;

  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function friendlyError(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (isAppError(error)) return error.message;
  if (typeof error === "object" && error !== null) {
    const supabaseError = error as { code?: string; message?: string; details?: string };
    const message = `${supabaseError.message ?? ""} ${supabaseError.details ?? ""}`;
    if (supabaseError.code === "PGRST202" || message.includes("Could not find the function")) {
      return "The Supabase create-pod function is missing or outdated. Re-run the database migration, then reload the Supabase schema.";
    }
    if (supabaseError.code === "42501") {
      return "Supabase denied this action. Check the authenticated function permissions.";
    }
    if (supabaseError.code === "P0001" && message.includes("UNAUTHENTICATED")) {
      return "Your Supabase session has expired. Please sign in again.";
    }
  }
  if (error instanceof Error) {
    if (error.message.includes("POD_FULL")) {
      return "This pod is full. Pods hold a maximum of 7 members.";
    }
    if (error.message.includes("ALREADY_MEMBER") || error.message.includes("UNIQUE constraint")) {
      return "You are already a member of this pod.";
    }
    if (error.message.includes("OWNER_CANNOT_LEAVE")) {
      return "As the owner, transfer ownership or delete the pod before leaving.";
    }
    if (error.message.includes("INVALID_OWNER")) {
      return "That member cannot be made owner.";
    }
    if (error.message.includes("SQLITE_CONSTRAINT")) {
      return "That action could not be completed. Please refresh and try again.";
    }
  }
  return fallback;
}
