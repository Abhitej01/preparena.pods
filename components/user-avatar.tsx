import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { avatarPalette, cn, initials } from "@/lib/utils";

type UserAvatarProps = {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  ring?: boolean;
};

const sizeClasses = {
  xs: "h-6 w-6 text-[9px]",
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-20 w-20 text-xl",
};

export function UserAvatar({
  name,
  src,
  size = "md",
  className,
  ring = false,
}: UserAvatarProps) {
  return (
    <Avatar
      className={cn(
        sizeClasses[size],
        ring && "ring-2 ring-white",
        "border-0",
        className,
      )}
      title={name}
    >
      {src ? <AvatarImage src={src} alt={name} /> : null}
      <AvatarFallback className={cn("font-bold", avatarPalette(name))}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

type AvatarStackProps = {
  users: Array<{ id: string; full_name: string; avatar_url: string | null }>;
  max?: number;
  size?: UserAvatarProps["size"];
  className?: string;
};

export function AvatarStack({ users, max = 4, size = "sm", className }: AvatarStackProps) {
  const visible = users.slice(0, max);
  const extra = users.length - visible.length;

  return (
    <div className={cn("flex items-center", className)} aria-label={`${users.length} members`}>
      <div className="flex -space-x-2">
        {visible.map((user) => (
          <UserAvatar
            key={user.id}
            name={user.full_name}
            src={user.avatar_url}
            size={size}
            ring
            className="ring-2 ring-white"
          />
        ))}
      </div>
      {extra > 0 ? (
        <span className="ml-2 text-xs font-semibold text-muted-foreground">+{extra}</span>
      ) : null}
    </div>
  );
}
