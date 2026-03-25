import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Circle, Undo, Redo, ArrowRight, ZoomIn, ZoomOut, Move } from 'lucide-react';

interface Point {
  x: number;
  y: number;
  id: string;
  isTransformed?: boolean;
}

interface Line {
  start: string;
  end: string;
  type: 'vertical' | 'diagonal';
  id: string;
}

interface HistoryState {
  points: Point[];
  lines: Line[];
}

export function ManualDrawingCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [scale, setScale] = useState(20);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [drawMode, setDrawMode] = useState<'point' | 'vertical' | 'diagonal'>('point');
  const [selectedPoint, setSelectedPoint] = useState<string | null>(null);
  const [operation, setOperation] = useState<'none' | 'expression'>('none');
  const [expression, setExpression] = useState('');

  const evaluateExpression = useCallback((expr: string, x: number, y: number) => {
    try {
      const safeEval = new Function('x', 'y', 't', `return ${expr}`);
      return safeEval(x, y, x);
    } catch (error) {
      console.error('Expression evaluation error:', error);
      return x;
    }
  }, []);

  const saveToHistory = useCallback(() => {
    const newState = { points: [...points], lines: [...lines] };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [points, lines, history, historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setPoints(prevState.points);
      setLines(prevState.lines);
      setHistoryIndex(historyIndex - 1);
    } else if (historyIndex === 0) {
      setPoints([]);
      setLines([]);
      setHistoryIndex(-1);
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setPoints(nextState.points);
      setLines(nextState.lines);
      setHistoryIndex(historyIndex + 1);
    }
  }, [history, historyIndex]);

  const canvasToMath = useCallback((canvasX: number, canvasY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const centerX = canvas.width / 2 + offset.x;
    const centerY = canvas.height / 2 + offset.y;

    return {
      x: (canvasX - rect.left - centerX) / scale,
      y: -(canvasY - rect.top - centerY) / scale
    };
  }, [scale, offset]);

  const mathToCanvas = useCallback((mathX: number, mathY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const centerX = canvas.width / 2 + offset.x;
    const centerY = canvas.height / 2 + offset.y;

    return {
      x: mathX * scale + centerX,
      y: -mathY * scale + centerY
    };
  }, [scale, offset]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2 + offset.x;
    const centerY = canvas.height / 2 + offset.y;

    // Calculate dynamic grid range based on scale
    const gridUnitsX = Math.ceil(canvas.width / (2 * scale)) + 5;
    const gridUnitsY = Math.ceil(canvas.height / (2 * scale)) + 5;

    // Draw grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;

    // Vertical grid lines
    for (let i = -gridUnitsX; i <= gridUnitsX; i++) {
      const x = centerX + i * scale;
      if (x >= 0 && x <= canvas.width) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
    }

    // Horizontal grid lines
    for (let i = -gridUnitsY; i <= gridUnitsY; i++) {
      const y = centerY - i * scale;
      if (y >= 0 && y <= canvas.height) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    }

    // Draw axes
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(canvas.width, centerY);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, canvas.height);
    ctx.stroke();

    // Draw axis labels
    ctx.fillStyle = '#374151';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // X-axis labels
    for (let i = -gridUnitsX; i <= gridUnitsX; i += 5) {
      if (i === 0) continue;
      const x = centerX + i * scale;
      if (x >= 0 && x <= canvas.width) {
        ctx.fillText(i.toString(), x, centerY + 5);
      }
    }

    // Y-axis labels
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = -gridUnitsY; i <= gridUnitsY; i += 5) {
      if (i === 0) continue;
      const y = centerY - i * scale;
      if (y >= 0 && y <= canvas.height) {
        ctx.fillText(i.toString(), centerX - 5, y);
      }
    }

    // Draw lines with different styles for original vs transformed
    lines.forEach(line => {
      const startPoint = points.find(p => p.id === line.start);
      const endPoint = points.find(p => p.id === line.end);

      if (startPoint && endPoint) {
        const start = mathToCanvas(startPoint.x, startPoint.y);
        const end = mathToCanvas(endPoint.x, endPoint.y);

        // Different styles for original vs transformed lines
        if (line.id.includes('transformed-line')) {
          ctx.strokeStyle = '#ec4899'; // Pink for transformed lines
          ctx.lineWidth = 3; // Thicker lines for transformed
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = '#3b82f6'; // Blue for original lines
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]); // Dashed lines for original
        }

        ctx.beginPath();
        ctx.moveTo(start.x, start.y);

        if (line.type === 'vertical') {
          ctx.lineTo(start.x, end.y);
        } else {
          ctx.lineTo(end.x, end.y);
        }

        ctx.stroke();
      }
    });

    // Draw all points while drawing, but only transformed points after transformation
    const hasTransformedPoints = points.some(p => p.isTransformed);

    points.forEach((point, index) => {
      // If there are transformed points, only show transformed ones
      if (hasTransformedPoints && !point.isTransformed) {
        return; // Skip original points when transformed points exist
      }

      const canvasPoint = mathToCanvas(point.x, point.y);

      // Different colors and sizes for original vs transformed points
      if (point.isTransformed) {
        ctx.fillStyle = '#ec4899'; // Pink for transformed
        ctx.beginPath();
        ctx.arc(canvasPoint.x, canvasPoint.y, 8, 0, 2 * Math.PI);
        ctx.fill();

        // Add white border for better visibility
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = point.id === selectedPoint ? '#f59e0b' : '#2563eb'; // Orange for selected, blue for original
        ctx.beginPath();
        ctx.arc(canvasPoint.x, canvasPoint.y, 6, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Draw point label
      ctx.fillStyle = '#374151';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const label = point.isTransformed ? `(${point.x.toFixed(1)}, ${point.y.toFixed(1)})` : `(${point.x.toFixed(1)}, ${point.y.toFixed(1)})`;

      const labelX = canvasPoint.x + 12;
      const labelY = canvasPoint.y - 8;

      // Simple background
      const metrics = ctx.measureText(label);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(labelX - 2, labelY - 12, metrics.width + 4, 14);

      ctx.fillStyle = point.isTransformed ? '#dc2626' : '#2563eb';
      ctx.fillText(label, labelX, labelY);
    });
  }, [points, lines, scale, offset, selectedPoint, mathToCanvas]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const mathCoords = canvasToMath(e.clientX, e.clientY);

    if (drawMode === 'point') {
      const newPoint: Point = {
        x: Math.round(mathCoords.x * 2) / 2,
        y: Math.round(mathCoords.y * 2) / 2,
        id: `point-${Date.now()}`
      };
      setPoints([...points, newPoint]);
      saveToHistory();
    } else if (drawMode === 'vertical' || drawMode === 'diagonal') {
      const nearestPoint = points.reduce((nearest, point) => {
        const dist = Math.sqrt(Math.pow(point.x - mathCoords.x, 2) + Math.pow(point.y - mathCoords.y, 2));
        const nearestDist = nearest ? Math.sqrt(Math.pow(nearest.x - mathCoords.x, 2) + Math.pow(nearest.y - mathCoords.y, 2)) : Infinity;
        return dist < nearestDist ? point : nearest;
      }, null as Point | null);

      if (nearestPoint) {
        if (!selectedPoint) {
          setSelectedPoint(nearestPoint.id);
        } else if (nearestPoint.id !== selectedPoint) {
          const newLine: Line = {
            start: selectedPoint,
            end: nearestPoint.id,
            type: drawMode,
            id: `line-${Date.now()}`
          };
          setLines([...lines, newLine]);
          setSelectedPoint(null);
          saveToHistory();
        }
      }
    }
  };

  useEffect(() => {
    // Mouse wheel zoom is disabled
  }, []);

  const applyOperation = () => {
    if (operation === 'none' || points.length === 0) return;

    // Keep only original points (remove all transformed points)
    const originalPoints = points.filter(p => !p.isTransformed);
    const originalLines = lines.filter(l => !l.id.includes('transformed-line'));

    // Create transformed points using expression (with correct order)
    const transformedPoints = originalPoints.map(point => {
      let newPoint = { ...point, isTransformed: true, id: `transformed-${Date.now()}-${Math.random()}` };

      // Parse and apply operations with correct order
      try {
        // Handle special case: -t inverts function
        if (expression === '-t') {
          // Special case: -t (mirror around y-axis only, not both axes)
          // This mirrors the shape around y-axis, keeping y the same
          newPoint.x = -point.x; // Mirror around y-axis
          newPoint.y = point.y; // Keep y the same (not inverted)
        } else if (expression === '-t+1') {
          // Special case: -t+1 (mirror and shift right)
          // Apply -t first, then +1 (moves right)
          newPoint.x = -point.x + 1; // Mirror then shift right
          newPoint.y = point.y; // Keep y the same
        } else if (expression.startsWith('-t/') || expression.startsWith('-t(')) {
          // Handle expressions like -t/3 or -t(3/6)
          let divisor = 1;
          let multiplier = 1;

          if (expression.includes('/')) {
            // Handle -t/3 format
            const parts = expression.split('/');
            if (parts.length === 2) {
              divisor = parseFloat(parts[1].trim());
            }
          } else if (expression.includes('(')) {
            // Handle -t(3/6) format
            const parenMatch = expression.match(/\(([^)]+)\)/);
            if (parenMatch) {
              const fractionContent = parenMatch[1].trim();
              if (fractionContent.includes('/')) {
                const fractionParts = fractionContent.split('/');
                if (fractionParts.length === 2) {
                  const numerator = parseFloat(fractionParts[0].trim());
                  const denominator = parseFloat(fractionParts[1].trim());
                  if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                    multiplier = numerator / denominator;
                  }
                }
              }
            }
          }

          // Apply -t/divisor or -t*multiplier
          if (divisor !== 1) {
            newPoint.x = -(point.x / divisor); // Apply division then negate
          } else if (multiplier !== 1) {
            newPoint.x = -(point.x * multiplier); // Apply multiplication then negate
          }
          newPoint.y = point.y; // Keep y the same
        } else if (expression.startsWith('t(') && expression.includes(')')) {
          // Handle expressions like t(6/9)-5
          const parenMatch = expression.match(/\(([^)]+)\)/);
          if (parenMatch) {
            const fractionContent = parenMatch[1].trim();
            let multiplier = 1;

            if (fractionContent.includes('/')) {
              const fractionParts = fractionContent.split('/');
              if (fractionParts.length === 2) {
                const numerator = parseFloat(fractionParts[0].trim());
                const denominator = parseFloat(fractionParts[1].trim());
                if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                  multiplier = numerator / denominator;
                }
              }
            }

            // Apply multiplication first
            let multipliedValue = point.x * multiplier;

            // Check for addition or subtraction after the parentheses
            const afterParenMatch = expression.match(/\([^)]+\)(.*)/);
            const remaining = afterParenMatch ? afterParenMatch[1].trim() : '';

            if (remaining.includes('-')) {
              const subParts = remaining.split('-');
              if (subParts.length === 2) {
                const subValue = parseFloat(subParts[1]);
                if (!isNaN(subValue)) {
                  // Apply subtraction after multiplication: (t*multiplier) - 5 (moves right)
                  multipliedValue = multipliedValue + subValue;
                }
              }
            } else if (remaining.includes('+')) {
              const addParts = remaining.split('+');
              if (addParts.length === 2) {
                const addValue = parseFloat(addParts[1]);
                if (!isNaN(addValue)) {
                  // Apply addition after multiplication: (t*multiplier) + 5 (moves left)
                  multipliedValue = multipliedValue - addValue;
                }
              }
            }

            newPoint.x = multipliedValue;
            newPoint.y = point.y;
          }
        } else if (expression === 't-') {
          // Special case: t- (change sign of x values only, keep same position)
          // This mirrors the shape around itself while keeping height constant
          newPoint.x = -point.x; // Change sign of x only
          newPoint.y = point.y; // Keep y the same
        } else if (expression.startsWith('-t*')) {
          // Handle expressions like -t*1.5 or -t*(3/2)
          const parts = expression.split('*');
          if (parts.length === 2) {
            const multiplierStr = parts[1].trim();
            let multiplier = parseFloat(multiplierStr);

            // Handle case like -t*(3/2) - extract the fraction from parentheses
            if (multiplierStr.includes('(') && multiplierStr.includes(')')) {
              // Extract content inside parentheses
              const parenMatch = multiplierStr.match(/\(([^)]+)\)/);
              if (parenMatch) {
                const fractionContent = parenMatch[1].trim();
                if (fractionContent.includes('/')) {
                  const fractionParts = fractionContent.split('/');
                  if (fractionParts.length === 2) {
                    const numerator = parseFloat(fractionParts[0].trim());
                    const denominator = parseFloat(fractionParts[1].trim());
                    if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                      multiplier = numerator / denominator;
                    }
                  }
                }
              }
            }

            if (!isNaN(multiplier) && multiplier !== 0) {
              // Apply -t*multiplier: first shrink, then negate (mirror and shrink)
              // For -t*1.5: -(t / 1.5) which mirrors and shrinks
              newPoint.x = -(point.x / multiplier);
              newPoint.y = point.y;
            }
          }
        } else if (expression.includes('*')) {
          // Handle complex expressions like t*2-6 or t*(3/2)
          const parts = expression.split('*');
          if (parts.length === 2) {
            const multiplierStr = parts[1].trim();
            let multiplier = parseFloat(multiplierStr);

            // Handle case like t*(3/2) - extract the fraction from parentheses
            if (multiplierStr.includes('(') && multiplierStr.includes(')')) {
              // Extract content inside parentheses
              const parenMatch = multiplierStr.match(/\(([^)]+)\)/);
              if (parenMatch) {
                const fractionContent = parenMatch[1].trim();
                if (fractionContent.includes('/')) {
                  const fractionParts = fractionContent.split('/');
                  if (fractionParts.length === 2) {
                    const numerator = parseFloat(fractionParts[0].trim());
                    const denominator = parseFloat(fractionParts[1].trim());
                    if (!isNaN(numerator) && !isNaN(denominator) && denominator !== 0) {
                      multiplier = numerator / denominator;
                    }
                  }
                }
              }
            }

            if (!isNaN(multiplier) && multiplier !== 0) {
              // Apply multiplication: t / multiplier (shrinks the function)
              // For t*(3/2), this means t / 1.5 which shrinks the function
              let multipliedValue = point.x / multiplier;

              // Check if there's addition or subtraction after multiplication
              // Look for operations outside the parentheses
              const afterParenMatch = parts[1].match(/\([^)]+\)(.*)/);
              const remaining = afterParenMatch ? afterParenMatch[1].trim() : '';

              if (remaining.includes('-')) {
                const subParts = remaining.split('-');
                if (subParts.length === 2) {
                  const subValue = parseFloat(subParts[1]);
                  if (!isNaN(subValue)) {
                    // Apply subtraction after multiplication: (t/multiplier) - 6 (moves right)
                    multipliedValue = multipliedValue + subValue;
                  }
                }
              } else if (remaining.includes('+')) {
                const addParts = remaining.split('+');
                if (addParts.length === 2) {
                  const addValue = parseFloat(addParts[1]);
                  if (!isNaN(addValue)) {
                    // Apply addition after multiplication: (t/multiplier) + 6 (moves left)
                    multipliedValue = multipliedValue - addValue;
                  }
                }
              }

              newPoint.x = multipliedValue;
              newPoint.y = point.y; // Keep y the same
            }
          } else {
            // Simple multiplication (shrinks the function)
            const value = parseFloat(expression.replace(/t\*\s*/, '').replace(/t\s*\*\s*/, '').replace(/.*\*\s*t/, '').replace(/.*\s*\*t/, ''));
            if (!isNaN(value) && value !== 0) {
              newPoint.x = point.x / value;
              newPoint.y = point.y;
            }
          }
        } else if (expression.includes('/') && !expression.includes('*')) {
          // Handle complex expressions like t/2+6
          const parts = expression.split('/');
          if (parts.length === 2) {
            const divisor = parseFloat(parts[1].trim());

            if (!isNaN(divisor) && divisor !== 0) {
              // Apply division: t * divisor (expands the function)
              let dividedValue = point.x * divisor;

              // Check if there's addition or subtraction after division
              const remaining = parts[1].trim();
              if (remaining.includes('+')) {
                const addParts = remaining.split('+');
                if (addParts.length === 2) {
                  const addValue = parseFloat(addParts[1]);
                  if (!isNaN(addValue)) {
                    // Apply addition after division: (t*divisor) + addValue (moves left)
                    dividedValue = dividedValue - addValue;
                  }
                }
              } else if (remaining.includes('-')) {
                const subParts = remaining.split('-');
                if (subParts.length === 2) {
                  const subValue = parseFloat(subParts[1]);
                  if (!isNaN(subValue)) {
                    // Apply subtraction after division: (t*divisor) - subValue (moves right)
                    dividedValue = dividedValue + subValue;
                  }
                }
              }

              newPoint.x = dividedValue;
              newPoint.y = point.y; // Keep y the same
            }
          } else {
            // Simple division (expands the function)
            const value = parseFloat(expression.replace(/t\/\s*/, '').replace(/t\s*\/\s*/, ''));
            if (!isNaN(value)) {
              newPoint.x = point.x * value;
              newPoint.y = point.y;
            }
          }
        } else if (expression.includes('+') && !expression.includes('-') && !expression.includes('*') && !expression.includes('/')) {
          // Handle expressions like t5+1 or t+1
          if (expression.includes('t') && expression.includes('+')) {
            const parts = expression.split('+');
            if (parts.length === 2) {
              const leftPart = parts[0].trim();
              const rightValue = parseFloat(parts[1].trim());

              if (!isNaN(rightValue)) {
                // Handle t5+1 format (implicit multiplication: t*5+1)
                if (leftPart.startsWith('t') && leftPart.length > 1) {
                  const multiplier = parseFloat(leftPart.substring(1));
                  if (!isNaN(multiplier)) {
                    // Apply: (t / multiplier) - rightValue (shrink + left)
                    newPoint.x = (point.x / multiplier) - rightValue;
                    newPoint.y = point.y;
                  }
                } else if (leftPart === 't') {
                  // Simple t+1 format
                  newPoint.x = point.x - rightValue; // moves left
                  newPoint.y = point.y;
                }
              }
            }
          }
        } else if (expression.includes('-') && expression !== '-t' && !expression.includes('+') && !expression.includes('*') && !expression.includes('/')) {
          // Handle expressions like t5-1 or t-1 or t5-
          if (expression.includes('t') && expression.includes('-')) {
            const parts = expression.split('-');
            if (parts.length === 2) {
              const leftPart = parts[0].trim();
              const rightValue = parseFloat(parts[1].trim());

              if (!isNaN(rightValue)) {
                // Handle t5-1 format (implicit multiplication: t*5-1)
                if (leftPart.startsWith('t') && leftPart.length > 1) {
                  const multiplier = parseFloat(leftPart.substring(1));
                  if (!isNaN(multiplier)) {
                    // Apply: (t / multiplier) + rightValue (shrink + right)
                    newPoint.x = (point.x / multiplier) + rightValue;
                    newPoint.y = point.y;
                  }
                } else if (leftPart === 't') {
                  // Simple t-1 format
                  newPoint.x = point.x + rightValue; // moves right
                  newPoint.y = point.y;
                }
              } else if (rightValue === 0 || isNaN(rightValue)) {
                // Handle t5- format (implicit multiplication: t*5 with trailing minus)
                if (leftPart.startsWith('t') && leftPart.length > 1) {
                  const multiplier = parseFloat(leftPart.substring(1));
                  if (!isNaN(multiplier)) {
                    // Apply: t / multiplier (shrink only, no shift)
                    newPoint.x = point.x / multiplier;
                    newPoint.y = point.y;
                  }
                } else if (leftPart === 't') {
                  // Simple t- format (same as t-)
                  newPoint.x = -point.x; // mirror around y-axis
                  newPoint.y = point.y;
                }
              }
            } else if (parts.length === 1 && expression.endsWith('-')) {
              // Handle t5- format (implicit multiplication: t*5 with trailing minus)
              const leftPart = parts[0].trim();
              if (leftPart.startsWith('t') && leftPart.length > 1) {
                const multiplier = parseFloat(leftPart.substring(1));
                if (!isNaN(multiplier)) {
                  // Apply: t / multiplier (shrink only, no shift)
                  newPoint.x = point.x / multiplier;
                  newPoint.y = point.y;
                }
              } else if (leftPart === 't') {
                // Simple t- format (same as t-)
                newPoint.x = -point.x; // mirror around y-axis
                newPoint.y = point.y;
              }
            }
          }
        } else {
          // For complex expressions, evaluate normally
          // Check for implicit multiplication patterns like t5, t*2, 2t
          // Handle negative patterns first
          if (expression.match(/^-\d+t$/)) {
            // Handle -5t format (negative implicit multiplication: -5*t)
            const multiplier = parseFloat(expression.replace('-t', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = -(point.x / multiplier); // Apply: -(t / multiplier) (mirror + shrink)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^-\d*t$/)) {
            // Handle -5t format (negative implicit multiplication: -5*t) - backup pattern
            const multiplier = parseFloat(expression.replace('-t', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = -(point.x / multiplier); // Apply: -(t / multiplier) (mirror + shrink)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^\d*t$/)) {
            // Handle 5t format (implicit multiplication: 5*t)
            const multiplier = parseFloat(expression.replace('t', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = point.x / multiplier; // Apply: t / multiplier (shrinks)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^t\d+$/)) {
            // Handle t5 format (implicit multiplication: t*5)
            const multiplier = parseFloat(expression.substring(1));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = point.x / multiplier; // Apply: t / multiplier (shrinks)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^\d+t$/)) {
            // Handle 5t format (implicit multiplication: 5*t)
            const multiplier = parseFloat(expression.replace('t', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = point.x / multiplier; // Apply: t / multiplier (shrinks)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^\d*t$/)) {
            // Handle 5t format (implicit multiplication: 5*t) - backup pattern
            const multiplier = parseFloat(expression.replace('t', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = point.x / multiplier; // Apply: t / multiplier (shrinks)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^\d*\*t$/)) {
            // Handle 2*t format
            const multiplier = parseFloat(expression.replace('*t', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = point.x / multiplier; // Apply: t / multiplier (shrinks)
              newPoint.y = point.y;
            }
          } else if (expression.match(/^t\*\d+$/)) {
            // Handle t*2 format
            const multiplier = parseFloat(expression.replace('t*', ''));
            if (!isNaN(multiplier) && multiplier !== 0) {
              newPoint.x = point.x / multiplier; // Apply: t / multiplier (shrinks)
              newPoint.y = point.y;
            }
          } else {
            newPoint.x = evaluateExpression(expression, point.x, point.y);
            newPoint.y = evaluateExpression(expression, point.x, point.y);
          }
        }
      } catch (error) {
        console.error('Expression parsing error:', error);
        // Fallback to normal evaluation
        newPoint.x = evaluateExpression(expression, point.x, point.y);
        newPoint.y = evaluateExpression(expression, point.x, point.y);
      }

      return newPoint;
    });

    // Create transformed lines with same structure as original
    const transformedLines = originalLines.map(line => {
      // Find the corresponding transformed points
      const startTransformedIndex = originalPoints.findIndex(p => p.id === line.start);
      const endTransformedIndex = originalPoints.findIndex(p => p.id === line.end);

      if (startTransformedIndex !== -1 && endTransformedIndex !== -1) {
        return {
          ...line,
          start: transformedPoints[startTransformedIndex].id,
          end: transformedPoints[endTransformedIndex].id,
          id: `transformed-line-${Date.now()}-${Math.random()}`
        };
      }
      return line;
    });

    // Combine original and new transformed
    setPoints([...originalPoints, ...transformedPoints]);
    setLines([...originalLines, ...transformedLines]);
    saveToHistory();
  };

  const clearCanvas = () => {
    setPoints([]);
    setLines([]);
    setSelectedPoint(null);
  };

  return (
    <Card className="w-full shadow-lg border-primary/10 overflow-hidden">
      <div className="h-2 bg-primary w-full" />
      <CardHeader className="bg-slate-50 border-b">
        <CardTitle className="flex items-center gap-2 text-primary">
          <Circle className="w-5 h-5" />
          Manual Signal Drawing
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Label className="text-sm font-semibold text-primary">Drawing Mode:</Label>
            <Select value={drawMode} onValueChange={(value: any) => setDrawMode(value)}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="point">Point</SelectItem>
                <SelectItem value="vertical">Vertical</SelectItem>
                <SelectItem value="diagonal">Diagonal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={undo} disabled={historyIndex < 0} size="sm" variant="outline" title="Undo">
              <Undo className="w-4 h-4 ml-1" />
              Undo
            </Button>
            <Button onClick={redo} disabled={historyIndex >= history.length - 1} size="sm" variant="outline" title="Redo">
              <Redo className="w-4 h-4 ml-1" />
              Redo
            </Button>
            <Button onClick={clearCanvas} size="sm" variant="destructive">
              Clear All
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <Label className="text-sm font-semibold text-primary">Mathematical Operations:</Label>
          <Select value={operation} onValueChange={(value: any) => setOperation(value)}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="expression">Expression</SelectItem>
            </SelectContent>
          </Select>

          {operation === 'expression' && (
            <>
              <Input
                value={expression}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setExpression(e.target.value)}
                placeholder={expression ? "" : "Examples: t*1.5-1, t*2-1, t*0.5-1, t+1, t-1, t/2+6, t*(3/2), t5+1, -t, t-, -t+1, -t*1.5, -t/3, -t(3/6), t(6/9)-5, ..."}
                className="w-48 px-3 py-2 font-mono text-center"
                dir="ltr"
              />
              <Button onClick={applyOperation} size="sm">
                <ArrowRight className="w-4 h-4 ml-2" />
                Apply
              </Button>
            </>
          )}
        </div>

        <div className="flex justify-center">
          <div className="relative border-2 border-slate-300 rounded-lg overflow-hidden shadow-inner">
            <canvas
              ref={canvasRef}
              width={800}
              height={600}
              className="cursor-crosshair bg-white"
              onClick={handleCanvasClick}
            />

            {/* Legend */}
            <div className="absolute top-3 left-3 bg-white/95 backdrop-blur p-2 rounded-lg text-xs text-slate-600 shadow-lg border border-slate-200">
              <div className="font-semibold mb-1">Legend:</div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-4 h-0.5 bg-blue-500" style={{ borderTop: '2px dashed #3b82f6' }}></div>
                <span>Original Shape</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-0.5 bg-pink-500"></div>
                <span>Transformed Shape</span>
              </div>
            </div>

            <div className="absolute top-3 right-3 bg-white/95 backdrop-blur p-2 rounded-lg text-xs text-slate-600 shadow-lg border border-slate-200">
              <p className="mb-1 text-xs">• Click to add point</p>
              <p className="mb-1 text-xs">• Select line mode to connect points</p>
              <p className="mb-1 text-xs">• Use axis controls to pan view</p>
              <p className="mb-1 text-xs">• Apply operations to transform shape</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-2">
            <Label className="text-sm font-semibold text-primary">X-Axis:</Label>
            <Button onClick={() => setOffset({ ...offset, x: offset.x - 10 })} size="sm" variant="outline">
              ← Left
            </Button>
            <Button onClick={() => setOffset({ ...offset, x: offset.x + 10 })} size="sm" variant="outline">
              Right →
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-sm font-semibold text-primary">Y-Axis:</Label>
            <Button onClick={() => setOffset({ ...offset, y: offset.y - 10 })} size="sm" variant="outline">
              ↑ Up
            </Button>
            <Button onClick={() => setOffset({ ...offset, y: offset.y + 10 })} size="sm" variant="outline">
              ↓ Down
            </Button>
          </div>
          <Button onClick={() => setOffset({ x: 0, y: 0 })} size="sm" variant="outline">
            Center Origin
          </Button>
        </div>

        <div className="flex items-center justify-center gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div className="flex items-center gap-2">
            <Label className="text-sm font-semibold text-primary">Zoom:</Label>
            <Button onClick={() => setScale(Math.max(5, scale - 5))} size="sm" variant="outline">
              <ZoomOut className="w-4 h-4 mr-1" />
              Zoom Out
            </Button>
            <Button onClick={() => setScale(Math.min(50, scale + 5))} size="sm" variant="outline">
              <ZoomIn className="w-4 h-4 mr-1" />
              Zoom In
            </Button>
            <Button onClick={() => setScale(20)} size="sm" variant="outline">
              <Move className="w-4 h-4 mr-1" />
              Reset Zoom
            </Button>
          </div>
          <div className="text-sm text-slate-600">
            Scale: {scale}px/unit
          </div>
        </div>

        {points.some(p => p.isTransformed) && (
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
            <Label className="text-sm font-semibold text-primary mb-3 block">Transformation Values:</Label>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-4 py-2 text-left text-sm font-semibold text-slate-700">Point</th>
                    <th className="border border-slate-300 px-4 py-2 text-left text-sm font-semibold text-slate-700">t (old)</th>
                    <th className="border border-slate-300 px-4 py-2 text-left text-sm font-semibold text-slate-700">t new</th>
                    <th className="border border-slate-300 px-4 py-2 text-left text-sm font-semibold text-slate-700">Δt</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const originalPoints = points.filter(p => !p.isTransformed);
                    const transformedPoints = points.filter(p => p.isTransformed);

                    return originalPoints.map((originalPoint, index) => {
                      const transformedPoint = transformedPoints[index];
                      if (!transformedPoint) return null;

                      const deltaT = (transformedPoint.x - originalPoint.x).toFixed(1);

                      return (
                        <tr key={originalPoint.id} className="hover:bg-slate-50">
                          <td className="border border-slate-300 px-4 py-2 text-sm">P{index + 1}</td>
                          <td className="border border-slate-300 px-4 py-2 text-sm font-mono">({originalPoint.x.toFixed(1)}, {originalPoint.y.toFixed(1)})</td>
                          <td className="border border-slate-300 px-4 py-2 text-sm font-mono text-red-600 font-semibold">({transformedPoint.x.toFixed(1)}, {transformedPoint.y.toFixed(1)})</td>
                          <td className="border border-slate-300 px-4 py-2 text-sm font-mono">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${parseFloat(deltaT) > 0
                              ? 'bg-green-100 text-green-800'
                              : parseFloat(deltaT) < 0
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                              }`}>
                              {deltaT}
                            </span>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
            <div className="mt-3 text-xs text-slate-600">
              <p>• Positive Δt: shift right</p>
              <p>• Negative Δt: shift left</p>
              <p>• Zero Δt: no horizontal shift</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
