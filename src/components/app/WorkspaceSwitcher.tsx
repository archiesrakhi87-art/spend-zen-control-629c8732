import { Check, ChevronsUpDown, Briefcase, Home, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWorkspace } from "@/lib/workspace-context";

export function WorkspaceSwitcher() {
  const { accounts, currentAccount, setCurrentAccountId } = useWorkspace();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  if (!currentAccount) return null;
  const Icon = currentAccount.account_type === "business" ? Briefcase : Home;
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-between text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <span className="flex items-center gap-2 truncate">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{currentAccount.name}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {accounts.map((a) => {
          const I = a.account_type === "business" ? Briefcase : Home;
          return (
            <DropdownMenuItem key={a.id} onClick={() => setCurrentAccountId(a.id)}>
              <I className="h-4 w-4" />
              <span className="truncate">{a.name}</span>
              {a.id === currentAccount.id && <Check className="h-4 w-4 ml-auto" />}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate({ to: "/onboarding", search: { new: 1 } as never })}>
          <Plus className="h-4 w-4" /> New workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}