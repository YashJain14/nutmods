"use client";

import { motion } from "motion/react";
import { BookOpen } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { useUser } from "@clerk/nextjs";
import {  SignUpButton} from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export default function NTUHeroSection() {
  const { isSignedIn, user } = useUser();
  const router = useRouter();

  const handleButtonClick = () => {
    if (isSignedIn) {

      router.push("/forum");
    }
    // If not signed in, SignInButton will handle the sign-in flow
  };

  return (
    <div className="relative  flex  flex-col items-center justify-center">
      <NavBar />
      <div className="absolute inset-y-0 left-0 h-full w-px bg-neutral-200/80 dark:bg-neutral-800/80">
        <div className="absolute top-0 h-40 w-px bg-gradient-to-b from-transparent via-blue-500 to-transparent" />
      </div>
      <div className="absolute inset-y-0 right-0 h-full w-px bg-neutral-200/80 dark:bg-neutral-800/80">
        <div className="absolute h-40 w-px bg-gradient-to-b from-transparent via-purple-500 to-transparent" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px w-full bg-neutral-200/80 dark:bg-neutral-800/80">
        <div className="absolute mx-auto h-px w-40 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
      </div>
      <div className="px-4 py-10 md:py-20">
        <h1 className="relative z-10 mx-auto max-w-4xl text-center text-2xl font-bold text-slate-700 md:text-4xl lg:text-7xl dark:text-slate-300">
          {"Plan your perfect NTU semester"
            .split(" ")
            .map((word, index) => (
              <motion.span
                key={index}
                initial={{ opacity: 0, filter: "blur(4px)", y: 10 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.1,
                  ease: "easeInOut",
                }}
                className="mr-2 inline-block"
              >
                {word}
              </motion.span>
            ))}
        </h1>
        <motion.p
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          transition={{
            duration: 0.3,
            delay: 0.8,
          }}
          className="relative z-10 mx-auto max-w-xl py-4 text-center text-lg font-normal text-neutral-600 dark:text-neutral-400"
        >
          Smart timetable optimization, peer forums for course insights, and collaborative planning tools designed specifically for NTU students.
        </motion.p>
        <motion.div
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          transition={{
            duration: 0.3,
            delay: 1,
          }}
          className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-4"
        >
          {isSignedIn ? (
            <button 
              onClick={handleButtonClick}
              className="w-60 transform rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-2 font-medium text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
            >
              Get Started
            </button>
          ) : (
            <SignUpButton mode="modal">
              <button className="w-60 transform rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-2 font-medium text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
                Sign Up
              </button>
            </SignUpButton>
          )}
        </motion.div>
        <motion.div
          initial={{
            opacity: 0,
            y: 10,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.3,
            delay: 1.2,
          }}
          className="relative z-10 mt-20 rounded-3xl border border-neutral-200 bg-neutral-100 p-4 shadow-md dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="w-full overflow-hidden rounded-xl border border-gray-300 dark:border-gray-700">
            <div className="aspect-[16/9] h-auto w-full bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
              <div className="bg-white rounded-2xl shadow-xl p-8 max-w-4xl w-full mx-4">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-gray-900">Your Timetable</h3>
                    <div className="space-y-2">
                      <div className="bg-gradient-to-r from-blue-100 to-blue-200 p-3 rounded-lg text-sm">
                        <div className="font-medium">9:00 AM - CE1001</div>
                        <div className="text-gray-600">Digital Logic</div>
                      </div>
                      <div className="bg-gradient-to-r from-purple-100 to-purple-200 p-3 rounded-lg text-sm">
                        <div className="font-medium">11:00 AM - MA1508</div>
                        <div className="text-gray-600">Math Analysis</div>
                      </div>
                      <div className="bg-gradient-to-r from-blue-100 to-purple-100 p-3 rounded-lg text-sm">
                        <div className="font-medium">2:00 PM - CS1010</div>
                        <div className="text-gray-600">Programming</div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-gray-900">Course Forum</h3>
                    <div className="space-y-3">
                      <div className="border border-gray-200 rounded-lg p-3">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">CE1001 - Digital Logic</span>
                          <div className="flex">
                            {[1,2,3,4,5].map(star => (
                              <div key={star} className="w-3 h-3 bg-yellow-400 rounded-full mr-1"></div>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-gray-600">"Great prof, manageable workload" - Student</p>
                      </div>
                      <div className="border border-gray-200 rounded-lg p-3">
                        <div className="text-sm font-medium mb-1">Latest Discussion</div>
                        <p className="text-xs text-gray-600">"Anyone have notes for Lecture 5?"</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}