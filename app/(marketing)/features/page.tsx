"use client"

import React from "react"
import { FeaturesSectionWithHoverEffects } from "@/components/ui/feature-section-with-hover-effect"

export default function FeaturesSectionWithHoverEffectsDemo() {
  return (
    <div>
      <div className="container mx-auto py-12">
        <h1 className="mb-8 text-center text-4xl font-bold">Features</h1>
        <p className="text-muted-foreground mx-auto mb-12 max-w-2xl text-center">
          Discover the powerful features that make our platform the perfect
          solution for your needs.
        </p>
        <FeaturesSectionWithHoverEffects />
      </div>
    </div>
  )
}
