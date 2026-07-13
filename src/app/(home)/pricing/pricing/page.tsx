"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { Loader2, CrownIcon, MailIcon, CheckCircle2 } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PricingPage = () => {
  const { user } = useUser();
  const trpc = useTRPC();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  
  const hasProAccess = user?.publicMetadata?.plan === "pro";

  const upgradeMutation = useMutation(trpc.upgrade.createRequest.mutationOptions({
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Upgrade request submitted successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to submit request");
      setIsSubmitting(false);
    }
  }));

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const phoneNumber = formData.get("phoneNumber") as string;
    const location = formData.get("location") as string;

    upgradeMutation.mutate({ email, phoneNumber, location });
  };

  if (hasProAccess) {
    return (
      <div className="flex flex-col max-w-3xl mx-auto w-full px-4 pt-24 text-center">
        <CrownIcon className="w-16 h-16 mx-auto text-yellow-500 mb-6" />
        <h1 className="text-4xl font-bold mb-4">You are Premium!</h1>
        <p className="text-xl text-muted-foreground">
          Enjoy your unlimited prompts and premium features.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col max-w-3xl mx-auto w-full px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">Upgrade to Premium</h1>
        <p className="text-xl text-muted-foreground">
          Unlock unlimited creativity for just $9
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
          <div className="flex items-center gap-x-2 mb-6">
            <CrownIcon className="text-yellow-500 w-6 h-6" />
            <h2 className="text-2xl font-semibold">Pro Plan</h2>
          </div>
          <div className="text-4xl font-bold mb-6">$9 <span className="text-base font-normal text-muted-foreground">/ one-time</span></div>
          
          <ul className="space-y-4 mb-8">
            <li className="flex items-center gap-x-3">
              <CheckCircle2 className="text-green-500 w-5 h-5" />
              <span>Unlimited prompts (30 soft cap)</span>
            </li>
            <li className="flex items-center gap-x-3">
              <CheckCircle2 className="text-green-500 w-5 h-5" />
              <span>Priority generation speed</span>
            </li>
            <li className="flex items-center gap-x-3">
              <CheckCircle2 className="text-green-500 w-5 h-5" />
              <span>Access to all premium models</span>
            </li>
          </ul>

          <div className="bg-muted/50 p-4 rounded-lg border border-border/50 text-sm">
            <p className="flex items-center gap-x-2 font-medium mb-1">
              <MailIcon className="w-4 h-4" /> Manual Activation
            </p>
            <p className="text-muted-foreground">
              Please submit the form and contact <strong>abdurrehmanaziz444@gmail.com</strong> for quick activation.
            </p>
          </div>
        </div>

        <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
          <h3 className="text-xl font-semibold mb-6">Request Upgrade</h3>
          {submitted ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h4 className="text-lg font-medium mb-2">Request Sent!</h4>
              <p className="text-muted-foreground text-sm">
                We&apos;ve received your request. Please email abdurrehmanaziz444@gmail.com to proceed with the $9 payment.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" name="email" type="email" required placeholder="you@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input id="phoneNumber" name="phoneNumber" type="tel" required placeholder="+1 234 567 890" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location / City</Label>
                <Input id="location" name="location" type="text" required placeholder="New York, USA" />
              </div>
              <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...
                  </>
                ) : (
                  "Submit Request"
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
