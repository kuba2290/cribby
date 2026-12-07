"use client"

import { FaqSection } from "@/components/ui/aboutUs-section"

const DEMO_FAQS = [
  {
    question: "Our story",
    answer:
      "We are passionate about building tools that help people work smarter and achieve more.Our platform combines cutting edge technology with intuitive design to create a seamless experience for users"
  },
  {
    question: "Our Mission",
    answer:
      "To bridge the automation gap by providing businesses with bespoke AI-driven solutions that optimize operations, enhance customer experiences and scale effectively."
  },
  {
    question: "Core values",
    answer: (
      <>
        - Innovation is everything we do <br />
        - Customer success is our success <br />
        - Transparency and Trust <br />- Continuous Improvement
      </>
    )
  }
]

export default function AboutPage() {
  return (
    <FaqSection
      className="bg-gradient-to-r from-rose-100 to-teal-100"
      title="About Us "
      description="Everything you need to know about CribblrAI"
      items={DEMO_FAQS}
      contactInfo={{
        title: "Still have questions?",
        description: "We're here to help you",
        buttonText: "Contact Support",
        onContact: () => console.log("Contact support clicked")
      }}
    />
  )
}
