"use client"

import { useState } from "react"
import { AreaStepIndicator } from "@/components/area/area-step-indicator"
import { AreaStepOne } from "@/components/area/area-step-one"
import { AreaStepTwo } from "@/components/area/area-step-two"

export type AreaPipelineData = {
  uploadedFile: File | null
  imageUrl: string | null
  result: any | null
}

export default function AreaPage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [pipelineData, setPipelineData] = useState<AreaPipelineData>({
    uploadedFile: null,
    imageUrl: null,
    result: null,
  })

  const updatePipelineData = (updates: Partial<AreaPipelineData>) => {
    setPipelineData((prev) => ({ ...prev, ...updates }))
  }

  const goToStep = (step: number) => {
    setCurrentStep(step)
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 py-4 md:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Area Calculator</h1>
              <p className="text-sm text-muted-foreground mt-1">Automated room area calculation system</p>
            </div>
          </div>
        </div>
      </header>

      <div className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <AreaStepIndicator currentStep={currentStep} onStepClick={goToStep} pipelineData={pipelineData} />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 md:px-8">
        {currentStep === 1 && (
          <AreaStepOne
            pipelineData={pipelineData}
            updatePipelineData={updatePipelineData}
            goToNextStep={() => goToStep(2)}
          />
        )}
        {currentStep === 2 && (
          <AreaStepTwo
            pipelineData={pipelineData}
            updatePipelineData={updatePipelineData}
            goToPrevStep={() => goToStep(1)}
          />
        )}
      </div>
    </main>
  )
}
