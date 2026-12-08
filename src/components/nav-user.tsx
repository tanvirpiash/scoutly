"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useWebPush } from "@/hooks/use-web-push";
import { AuthSessionData } from "@/types/auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff, BellRing, ChevronsUpDown, LogOut } from "lucide-react";
import { toast } from "sonner";

export function NavUser({ user }: { user: AuthSessionData }) {
  const push = useWebPush();

  const togglePush = async () => {
    try {
      if (push.subscribed) {
        await push.disable();
        toast.success("Desktop notifications disabled");
      } else {
        await push.enable();
        toast.success("Desktop notifications enabled", {
          description: "You'll be notified about new voice recordings even when this tab is closed.",
        });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change notification settings");
    }
  };

  const sendTestPush = async () => {
    try {
      const res = await push.sendTest();
      toast.success(res.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send a test notification");
    }
  };

  const router = useRouter();
  const queryClient = useQueryClient();
  const logoutMutation = useMutation({
    mutationFn: async () => {
      // Stop desktop notifications for this browser before the session goes away.
      await push.disable();
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message || "Logout failed. Please try again.");
    },
    onSuccess: () => {
      queryClient.clear(); // drop the signed-out user's cached data
      toast.success("Signed out successfully");
      router.replace("/login");
      router.refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleSignOut = () => {
    logoutMutation.mutate();
  };

  const userInitials = user.name ? user.name.charAt(0).toUpperCase() + user.name.charAt(1).toUpperCase() : "";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size='lg'
                className='data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground'
              />
            }
          >
            <Avatar className='h-8 w-8 rounded-lg'>
              <AvatarFallback className='rounded-lg bg-brand text-brand-foreground font-semibold'>{userInitials}</AvatarFallback>
            </Avatar>
            <div className='grid flex-1 text-left text-sm leading-tight'>
              <span className='truncate font-medium'>{user.name}</span>
              <span className='truncate text-xs'>{user.email}</span>
            </div>
            <ChevronsUpDown className='ml-auto size-4' />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-(--anchor-width) min-w-56 rounded-lg'
            side='bottom'
            align='end'
            sideOffset={4}
          >
            <DropdownMenuLabel className='p-0 font-normal'>
              <div className='flex items-center gap-2 px-1 py-1.5 text-left text-sm'>
                <Avatar className='h-8 w-8 rounded-lg'>
                  <AvatarFallback className='rounded-lg bg-brand text-brand-foreground font-semibold'>{userInitials}</AvatarFallback>
                </Avatar>
                <div className='grid flex-1 text-left text-sm leading-tight'>
                  <span className='truncate font-medium'>{user.name}</span>
                  <span className='truncate text-xs'>{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {push.available && (
              <>
                <DropdownMenuItem disabled={push.busy} onClick={togglePush} className='hover:cursor-pointer'>
                  {push.subscribed ? <BellOff className='h-4 w-4' /> : <Bell className='h-4 w-4' />}
                  {push.subscribed ? "Disable desktop notifications" : "Enable desktop notifications"}
                </DropdownMenuItem>
                {push.subscribed && (
                  <DropdownMenuItem onClick={sendTestPush} className='hover:cursor-pointer'>
                    <BellRing className='h-4 w-4' />
                    Send test notification
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem
              nativeButton
              render={
                <button
                  disabled={logoutMutation.isPending}
                  onClick={handleSignOut}
                  className='flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:cursor-pointer hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50'
                />
              }
            >
              <LogOut className='h-4 w-4' />
              {logoutMutation.isPending ? "Signing out..." : "Sign Out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
