import React from 'react';
import { motion } from 'motion/react';
import { Zap, Shield, Cpu, Globe, MessageSquare, ArrowRight, Mail, MapPin, Phone, Layers } from 'lucide-react';
import { cn } from '../lib/utils';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onTryAssistant: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onLogin, onTryAssistant }) => {
  return (
    <div className="w-full bg-black text-white selection:bg-orange-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-black/50 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Cpu className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tighter">NEURAL CORE</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/60">
            <a href="#home" className="hover:text-white transition-colors">Home</a>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#about" className="hover:text-white transition-colors">About</a>
            <a href="#contact" className="hover:text-white transition-colors">Contact</a>
          </div>

          <div className="flex items-center gap-4">
            <button onClick={onLogin} className="text-sm font-medium hover:text-orange-400 transition-colors">Login</button>
            <button 
              onClick={onGetStarted}
              className="bg-white text-black px-5 py-2 rounded-full text-sm font-bold hover:bg-orange-500 hover:text-white transition-all active:scale-95"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="relative pt-40 pb-20 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-orange-500/10 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold tracking-widest uppercase mb-6">
              Next Generation AI
            </span>
            <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-[0.9] mb-8">
              ARCHITECTING THE <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-600">FUTURE OF INTELLIGENCE</span>
            </h1>
            <p className="max-w-2xl mx-auto text-lg text-white/40 mb-10 leading-relaxed">
              Experience the world's most advanced AI companion. From system architecture to real-time voice interaction, Neural Core is your ultimate digital partner.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={onTryAssistant}
                className="w-full sm:w-auto bg-orange-500 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-orange-600 transition-all flex items-center justify-center gap-2 group shadow-xl shadow-orange-500/20"
              >
                Launch Assistant <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button 
                onClick={onGetStarted}
                className="w-full sm:w-auto bg-white/5 border border-white/10 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all"
              >
                Sign Up Now
              </button>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="mt-20 relative"
          >
            <div className="absolute inset-0 bg-orange-500/20 blur-[100px] rounded-full" />
            <div className="relative bg-zinc-900/50 border border-white/10 rounded-3xl p-4 backdrop-blur-2xl shadow-2xl overflow-hidden aspect-video max-w-5xl mx-auto">
              <div className="flex items-center gap-2 mb-4 px-2">
                <div className="w-3 h-3 rounded-full bg-red-500/50" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                <div className="w-3 h-3 rounded-full bg-green-500/50" />
              </div>
              <div className="grid grid-cols-12 gap-4 h-full">
                <div className="col-span-3 bg-black/40 rounded-xl p-4 border border-white/5">
                  <div className="space-y-4">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="h-4 bg-white/5 rounded-full w-full animate-pulse" />
                    ))}
                  </div>
                </div>
                <div className="col-span-9 bg-black/20 rounded-xl border border-white/5 p-8 flex flex-col items-center justify-center">
                  <Cpu className="w-20 h-20 text-orange-500 animate-pulse mb-4" />
                  <div className="text-orange-500 font-mono text-sm tracking-widest">NEURAL LINK ACTIVE</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 px-6 bg-zinc-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-4">ENGINEERED FOR EXCELLENCE</h2>
            <p className="text-white/40 max-w-xl mx-auto">Powerful features designed to augment your capabilities and streamline your workflow.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<MessageSquare className="w-6 h-6" />}
              title="Real-time Voice"
              description="Low-latency neural voice interaction that feels human and responsive."
            />
            <FeatureCard 
              icon={<Zap className="w-6 h-6" />}
              title="Ultra Fast"
              description="Powered by Gemini 2.5 Flash for near-instant responses and reasoning."
            />
            <FeatureCard 
              icon={<Shield className="w-6 h-6" />}
              title="Secure Core"
              description="Enterprise-grade security with neural authentication and data encryption."
            />
            <FeatureCard 
              icon={<Globe className="w-6 h-6" />}
              title="Web Architect"
              description="Build stunning websites and applications using natural language."
            />
            <FeatureCard 
              icon={<Cpu className="w-6 h-6" />}
              title="System Control"
              description="Directly manage your hardware parameters through the AI interface."
            />
            <FeatureCard 
              icon={<Layers className="w-6 h-6" />}
              title="Neural Studio"
              description="Visualize the AI's thought process and architectural blueprints in real-time."
            />
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-32 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-20 items-center">
          <div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-8 leading-tight">
              BEYOND JUST A <br /> CHATBOT.
            </h2>
            <p className="text-lg text-white/60 mb-8 leading-relaxed">
              Neural Core was founded on the principle that AI should be an extension of human creativity, not a replacement for it. We've built a system that understands context, architecture, and intent.
            </p>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0">
                  <Zap className="w-6 h-6 text-orange-500" />
                </div>
                <div>
                  <h4 className="font-bold mb-1">Adaptive Learning</h4>
                  <p className="text-sm text-white/40">The system evolves with your usage patterns to provide better assistance.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
                  <Globe className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <h4 className="font-bold mb-1">Global Infrastructure</h4>
                  <p className="text-sm text-white/40">Access your assistant from anywhere with seamless cloud synchronization.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-orange-500/10 blur-[100px] rounded-full" />
            <img 
              src="https://picsum.photos/seed/tech/800/1000" 
              alt="Technology" 
              className="relative rounded-3xl border border-white/10 shadow-2xl grayscale hover:grayscale-0 transition-all duration-700"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-32 px-6 bg-zinc-950">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-20">
            <div>
              <h2 className="text-4xl md:text-5xl font-bold tracking-tighter mb-8">GET IN TOUCH</h2>
              <p className="text-white/40 mb-12">Have questions about Neural Core? Our team is here to help you integrate AI into your workflow.</p>
              
              <div className="space-y-8">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                    <Mail className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <div className="text-sm text-white/40">Email Us</div>
                    <div className="font-medium">hello@neuralcore.ai</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <div className="text-sm text-white/40">Visit Us</div>
                    <div className="font-medium">Silicon Valley, CA</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                    <Phone className="w-5 h-5 text-orange-500" />
                  </div>
                  <div>
                    <div className="text-sm text-white/40">Call Us</div>
                    <div className="font-medium">+1 (555) 000-CORE</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 p-10 rounded-3xl backdrop-blur-xl">
              <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-widest">First Name</label>
                    <input type="text" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" placeholder="John" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Last Name</label>
                    <input type="text" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" placeholder="Doe" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Email Address</label>
                  <input type="email" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors" placeholder="john@example.com" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Message</label>
                  <textarea className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-orange-500 transition-colors h-32" placeholder="How can we help?" />
                </div>
                <button className="w-full bg-orange-500 text-white py-4 rounded-xl font-bold hover:bg-orange-600 transition-all shadow-lg shadow-orange-500/20">
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tighter">NEURAL CORE</span>
          </div>
          <div className="flex gap-8 text-sm text-white/40">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Documentation</a>
          </div>
          <div className="text-sm text-white/20">
            © 2026 Neural Core AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <div className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:border-orange-500/50 transition-all group">
    <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
      <div className="text-orange-500">{icon}</div>
    </div>
    <h3 className="text-xl font-bold mb-3">{title}</h3>
    <p className="text-white/40 text-sm leading-relaxed">{description}</p>
  </div>
);
