"use client";

import Link from "next/link";
import { ArrowRight, Cpu, Crown, Sparkles, Terminal, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100, damping: 10 }
  }
};

export function LandingClient() {
  return (
    <div className="flex flex-col mx-auto w-full overflow-hidden">
      {/* Background glowing effects */}
      <div className="absolute top-0 inset-x-0 h-[500px] bg-gradient-to-b from-purple-500/20 via-blue-500/10 to-transparent blur-3xl -z-10 opacity-50" />
      
      <motion.div 
        className="max-w-6xl mx-auto w-full px-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section */}
        <section className="py-24 md:py-32 flex flex-col items-center text-center space-y-8 relative">
          
          <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/30 text-sm font-semibold backdrop-blur-md shadow-[0_0_15px_rgba(168,85,247,0.2)] hover:shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-shadow cursor-default">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>The God-Level AI Coding Assistant</span>
          </motion.div>
          
          <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tight leading-tight">
            Code Faster with <br />
            <span className="relative whitespace-nowrap">
              <span className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-blue-600 blur-2xl opacity-40 animate-pulse rounded-full" />
              <span className="relative text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-500 to-blue-500">
                EnigmaCoder
              </span>
            </span>
          </motion.h1>
          
          <motion.p variants={itemVariants} className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed font-light">
            Unleash the power of AI to build, debug, and scale your applications at lightning speed. EnigmaCoder is your dedicated pair-programmer that never sleeps.
          </motion.p>

          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-6 pt-8 z-10">
            <Button asChild size="lg" className="h-14 px-10 text-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-full shadow-[0_0_30px_rgba(168,85,247,0.4)] hover:shadow-[0_0_50px_rgba(168,85,247,0.6)] transition-all transform hover:-translate-y-1">
              <Link href="/app">
                <Rocket className="mr-2 w-5 h-5" /> Start Coding Now <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-14 px-10 text-lg rounded-full border-white/20 hover:bg-white/10 backdrop-blur-sm transition-all transform hover:-translate-y-1">
              <Link href="/pricing">
                View Pricing
              </Link>
            </Button>
          </motion.div>
        </section>

        {/* Features Grid */}
        <section className="py-24 border-t border-white/10 relative">
          <motion.div variants={itemVariants} className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Why EnigmaCoder?</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">Experience development like never before with state-of-the-art AI technology.</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            <motion.div variants={itemVariants} whileHover={{ y: -10 }} className="p-8 rounded-3xl bg-gradient-to-b from-white/5 to-transparent border border-white/10 space-y-6 hover:bg-white/10 transition-colors group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full group-hover:bg-blue-500/20 transition-colors" />
              <div className="w-14 h-14 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                <Terminal className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold">Smart Code Generation</h3>
              <p className="text-muted-foreground leading-relaxed">Instantly generate high-quality React, Next.js, and Node.js code with context-aware AI that understands your entire project.</p>
            </motion.div>
            
            <motion.div variants={itemVariants} whileHover={{ y: -10 }} className="p-8 rounded-3xl bg-gradient-to-b from-white/5 to-transparent border border-white/10 space-y-6 hover:bg-white/10 transition-colors group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-3xl rounded-full group-hover:bg-purple-500/20 transition-colors" />
              <div className="w-14 h-14 rounded-2xl bg-purple-500/20 flex items-center justify-center text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
                <Cpu className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold">Local Model Support</h3>
              <p className="text-muted-foreground leading-relaxed">Run models locally via Ollama for maximum privacy and zero latency. Your code never has to leave your machine.</p>
            </motion.div>
            
            <motion.div variants={itemVariants} whileHover={{ y: -10 }} className="p-8 rounded-3xl bg-gradient-to-b from-white/5 to-transparent border border-white/10 space-y-6 hover:bg-white/10 transition-colors group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 blur-3xl rounded-full group-hover:bg-yellow-500/20 transition-colors" />
              <div className="w-14 h-14 rounded-2xl bg-yellow-500/20 flex items-center justify-center text-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                <Crown className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-bold">Premium Power</h3>
              <p className="text-muted-foreground leading-relaxed">Upgrade for just $9/month to unlock unlimited prompts, priority generation speed, and exclusive access to the most advanced models.</p>
            </motion.div>
          </div>
        </section>
      </motion.div>
    </div>
  );
}
