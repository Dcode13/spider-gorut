"use client";

import { Lock, Mail } from "lucide-react";
import { useActionState } from "react";
import { login } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const icon = "absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground";
const label = "text-sm leading-none font-medium";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, { email: "", message: "" });

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="email" className={label}>Email</label>
        <div className="relative">
          <Mail className={icon} />
          <Input id="email" name="email" type="email" autoComplete="username" required
            defaultValue={state.email} className="h-12 pl-10" />
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className={label}>Password</label>
        <div className="relative">
          <Lock className={icon} />
          <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-12 pl-10" />
        </div>
      </div>
      {state.message && <p role="alert" className="text-sm text-destructive">{state.message}</p>}
      <Button type="submit" disabled={pending} className="h-12 w-full rounded-lg text-base hover:bg-primary-deep">
        {pending ? "Memproses..." : "Login"}
      </Button>
    </form>
  );
}
