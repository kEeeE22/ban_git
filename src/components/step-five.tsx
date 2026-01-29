"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { ArrowLeft, Loader2, Calculator, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { PipelineData } from "@/app/page"

type StepFiveProps = {
  pipelineData: PipelineData
  updatePipelineData: (updates: Partial<PipelineData>) => void
  goToPrevStep: () => void
}

type RoomData = {
  name: string
  vertices: string[]
  type: string
  area: number
  perimeter: number
}

type AreaResult = {
  units: string
  vertices: Record<string, { x: number; y: number }>
  walls: Record<string, any>
  rooms: Record<string, RoomData>
  symbols: Record<string, any>
  instances: Record<string, any>
}

export function StepFive({ pipelineData, updatePipelineData, goToPrevStep }: StepFiveProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleAnalyze = async () => {
    if (!pipelineData.areaUploadedFile) return

    setIsProcessing(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append("raw_img", pipelineData.areaUploadedFile)
      formData.append("window_color", "[255, 60, 128]")
      formData.append("wall_color", "[255, 255, 255]")
      formData.append("min_length", "10")
      formData.append("epsilon", "2.0")

      const response = await fetch("http://localhost:8000/floorplan-json", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()
      updatePipelineData({ areaResult: data })
      setSelectedRoomId(null)
      drawResult(data, null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calculation error")
    } finally {
      setIsProcessing(false)
    }
  }

  const drawResult = useCallback((data: AreaResult, highlightRoomId?: string | null) => {
    if (!canvasRef.current || !pipelineData.areaImageUrl) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)

      ctx.strokeStyle = '#3b82f6'
      ctx.lineWidth = 3
      Object.values(data.walls).forEach((wall: any) => {
        const v1 = data.vertices[wall.vStart]
        const v2 = data.vertices[wall.vEnd]
        ctx.beginPath()
        ctx.moveTo(v1.x, v1.y)
        ctx.lineTo(v2.x, v2.y)
        ctx.stroke()
      })

      Object.entries(data.rooms).forEach(([id, room], idx) => {
        const colors = ['rgba(239, 68, 68, 0.2)', 'rgba(34, 197, 94, 0.2)', 'rgba(59, 130, 246, 0.2)', 'rgba(168, 85, 247, 0.2)', 'rgba(245, 158, 11, 0.2)', 'rgba(236, 72, 153, 0.2)', 'rgba(20, 184, 166, 0.2)']
        const isHighlighted = highlightRoomId === id
        ctx.fillStyle = isHighlighted ? colors[idx % colors.length].replace('0.2', '0.5') : colors[idx % colors.length]
        ctx.strokeStyle = colors[idx % colors.length].replace('0.2', '0.8')
        ctx.lineWidth = isHighlighted ? 4 : 2

        ctx.beginPath()
        room.vertices.forEach((vId, i) => {
          const v = data.vertices[vId]
          if (i === 0) ctx.moveTo(v.x, v.y)
          else ctx.lineTo(v.x, v.y)
        })
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Vẽ các điểm vertices
        room.vertices.forEach((vId) => {
          const v = data.vertices[vId]
          ctx.beginPath()
          ctx.arc(v.x, v.y, 4, 0, 2 * Math.PI)
          ctx.fillStyle = '#fff'
          ctx.fill()
          ctx.strokeStyle = colors[idx % colors.length].replace('0.2', '1')
          ctx.lineWidth = 2
          ctx.stroke()
        })
      })
    }
    img.src = pipelineData.areaImageUrl
  }, [pipelineData.areaImageUrl])

  useEffect(() => {
    if (pipelineData.areaResult) {
      drawResult(pipelineData.areaResult, selectedRoomId)
    }
  }, [pipelineData.areaResult, selectedRoomId, drawResult])

  const handleRoomClick = (roomId: string) => {
    setSelectedRoomId(roomId === selectedRoomId ? null : roomId)
  }

  const downloadImage = () => {
    if (!canvasRef.current) return
    const link = document.createElement('a')
    link.download = 'area-result.png'
    link.href = canvasRef.current.toDataURL()
    link.click()
  }

  const SCALE_FACTOR = 0.033870670024314986
  const SCALE_FACTOR_SQUARED = SCALE_FACTOR * SCALE_FACTOR

  const result = pipelineData.areaResult as AreaResult | null
  const totalArea = result ? Object.values(result.rooms).reduce((sum, room) => sum + (room.area * SCALE_FACTOR_SQUARED), 0) : 0
  const roomCount = result ? Object.keys(result.rooms).length : 0

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Panel - Image */}
      <div className="lg:col-span-8">
        <Card className="border shadow-sm">
          <CardHeader className="border-b py-3 px-4 flex flex-row items-center justify-between bg-card">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={goToPrevStep} className="text-xs px-2">
                <ArrowLeft className="w-4 h-4 mr-1" /> Back
              </Button>
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded border border-primary/20">
                  <Calculator className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">Area Calculation</CardTitle>
                  <p className="text-xs text-muted-foreground">Room detection & measurement</p>
                </div>
              </div>
            </div>
            {result && (
              <Button variant="outline" size="sm" onClick={downloadImage}>
                <Download className="w-4 h-4 mr-2" /> Download
              </Button>
            )}
          </CardHeader>

          <CardContent className="p-0 relative bg-muted/20">
            {!result && !isProcessing && (
              <div className="p-8 flex flex-col items-center justify-center min-h-[500px]">
                <div className="w-full">
                  <div className="relative rounded-lg overflow-hidden border aspect-video bg-white mb-6">
                    <img
                      src={pipelineData.areaImageUrl || "/placeholder.svg"}
                      alt="Floor Plan"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <Button onClick={handleAnalyze} className="w-full h-12 font-semibold">
                    <Calculator className="w-4 h-4 mr-2" />
                    Analyze Floor Plan
                  </Button>
                </div>
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 z-50 bg-background/95 flex flex-col items-center justify-center">
                <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                <p className="text-sm font-semibold text-primary">Calculating areas...</p>
                <p className="text-xs text-muted-foreground mt-2">Processing floor plan</p>
              </div>
            )}

            {error && (
              <div className="p-8">
                <div className="p-4 bg-red-50 border border-red-200 rounded text-sm text-red-600">
                  {error}
                </div>
              </div>
            )}

            {result && (
              <div className="p-4">
                <div className="relative w-full overflow-auto bg-white rounded-lg border">
                  <canvas ref={canvasRef} className="max-w-full h-auto" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Panel - Room Info */}
      <div className="lg:col-span-4">
        <Card className="border shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-card">
            <CardTitle className="text-sm font-semibold">Room Information</CardTitle>
            {result && (
              <p className="text-xs text-muted-foreground mt-1">
                {roomCount} rooms - Total: {totalArea.toFixed(2)} m²
              </p>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {result ? (
              <div className="space-y-2 max-h-[600px] overflow-y-auto p-3">
                {Object.entries(result.rooms).map(([id, room], idx) => {
                  const colors = ['#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#ec4899', '#14b8a6']
                  const color = colors[idx % colors.length]
                  return (
                    <div
                      key={id}
                      onClick={() => handleRoomClick(id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        selectedRoomId === id ? 'bg-blue-50 border-blue-400 shadow-md' : 'bg-white hover:shadow-md'
                      }`}
                      style={{ borderLeftWidth: '4px', borderLeftColor: selectedRoomId === id ? color : color }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-sm">{room.name}</h3>
                        <Badge variant="outline" style={{ backgroundColor: `${color}20`, color: color, borderColor: color }}>
                          {room.type}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-xs text-muted-foreground">
                        <div className="flex justify-between">
                          <span>Area:</span>
                          <span className="font-mono font-semibold text-foreground">{(room.area * SCALE_FACTOR_SQUARED).toFixed(2)} m²</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Perimeter:</span>
                          <span className="font-mono">{(room.perimeter * SCALE_FACTOR).toFixed(2)} m</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Vertices:</span>
                          <span className="font-mono">{room.vertices.length}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No data available. Please analyze the floor plan.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
