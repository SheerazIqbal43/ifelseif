
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { EXAMPLES } from './constants';
import type { CExample, ParsedCCode, CVariable, ConditionalBlock, AnimationState, AnimationStatus, AnimationStep } from './types';

// --- UTILITY FUNCTIONS ---

const parseCCode = (code: string): ParsedCCode => {
    const variables: CVariable[] = [];
    const varRegex = /int\s+(\w+)\s*=\s*(-?\d+);/g;
    let varMatch;
    while ((varMatch = varRegex.exec(code)) !== null) {
        variables.push({ name: varMatch[1], value: parseInt(varMatch[2], 10) });
    }

    const structure: ConditionalBlock[] = [];
    let remainingCode = code.slice(code.indexOf("int main()"));
    let id = 0;

    const ifMatch = remainingCode.match(/if\s*\(([\s\S]*?)\)\s*\{([\s\S]*?)\}/);
    if (ifMatch) {
        structure.push({ id: id++, type: 'if', condition: ifMatch[1].trim(), body: ifMatch[2].trim() });
        const ifEndIndex = remainingCode.indexOf(ifMatch[0]) + ifMatch[0].length;
        remainingCode = remainingCode.substring(ifEndIndex);
    }

    const elseIfRegex = /^\s*else\s+if\s*\(([\s\S]*?)\)\s*\{([\s\S]*?)\}/;
    let elseIfMatch;
    while ((elseIfMatch = remainingCode.match(elseIfRegex))) {
        structure.push({ id: id++, type: 'else if', condition: elseIfMatch[1].trim(), body: elseIfMatch[2].trim() });
        const elseIfEndIndex = remainingCode.indexOf(elseIfMatch[0]) + elseIfMatch[0].length;
        remainingCode = remainingCode.substring(elseIfEndIndex);
    }
    
    const elseRegex = /^\s*else\s*\{([\s\S]*?)\}/;
    const elseMatch = remainingCode.match(elseRegex);
    if (elseMatch) {
        structure.push({ id: id++, type: 'else', condition: null, body: elseMatch[1].trim() });
    }

    return { variables, structure };
};

const evaluateCondition = (condition: string, vars: Record<string, number>): boolean => {
    try {
        const sanitizedCondition = condition.replace(/&&/g, '&&').replace(/\|\|/g, '||');
        const varNames = Object.keys(vars);
        const varValues = Object.values(vars);
        const func = new Function(...varNames, `return ${sanitizedCondition};`);
        return !!func(...varValues);
    } catch (e) {
        console.error("Evaluation error:", e);
        return false;
    }
};

const extractPrintf = (body: string): string => {
    const printfRegex = /printf\s*\("([\s\S]+?)"\);/s;
    const match = body.match(printfRegex);
    return match ? match[1] : '';
};

// --- SVG ICONS ---

const PlayIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
);
const ResetIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4c-4.41 0-8 3.59-8 8s3.59 8 8 8 8-3.59 8-8-3.59-8-8-8zm0 14c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6zm-1-8v4h2v-4h-2zm-2.5-2.5l1.41 1.41L12 9.83l2.09-2.09 1.41 1.41L13.41 11l2.09 2.09-1.41 1.41L12 12.17l-2.09 2.09-1.41-1.41L10.59 11z" transform="rotate(45 12 12)" /></svg>
);
const NextIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6-6-6z" /></svg>
);
const TerminalIcon: React.FC<{className?: string}> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 3h16c.55 0 1 .45 1 1v16c0 .55-.45 1-1 1H4c-.55 0-1-.45-1-1V4c0-.55.45-1 1-1zm2 4.5l3.5 3.5L6 14.5V13h6v-2H6V9.5z" /></svg>
);
const InfoIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" /></svg>
);

// --- UI COMPONENTS ---

const Controls: React.FC<{
  onStart: () => void;
  onNextStep: () => void;
  onReset: () => void;
  onExampleChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  status: AnimationStatus;
  examples: CExample[];
  currentExampleIndex: number;
}> = ({ onStart, onNextStep, onReset, onExampleChange, status, examples, currentExampleIndex }) => (
  <div className="flex flex-wrap items-center gap-2 p-4 bg-white rounded-b-lg border-t border-gray-200">
    {status === 'idle' && (
      <button onClick={onStart} className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-primary text-white font-semibold rounded-md shadow-sm hover:bg-primary-dark transition-colors">
        <PlayIcon className="w-5 h-5 mr-2" /> Start
      </button>
    )}
    {status === 'running' && (
      <button onClick={onNextStep} className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-blue-500 text-white font-semibold rounded-md shadow-sm hover:bg-blue-600 transition-colors">
        <NextIcon className="w-5 h-5 mr-2" /> Next Step
      </button>
    )}
    {status === 'finished' && (
      <button disabled className="flex-1 inline-flex items-center justify-center px-4 py-2 bg-gray-400 text-white font-semibold rounded-md cursor-not-allowed">
        Finished
      </button>
    )}
    <button onClick={onReset} title="Reset Animation" className="p-2 bg-gray-200 text-gray-700 font-semibold rounded-md hover:bg-gray-300 transition-colors">
      <ResetIcon className="w-6 h-6" />
    </button>
    <div className="relative w-full sm:w-auto sm:flex-1">
      <select value={currentExampleIndex} onChange={onExampleChange} disabled={status !== 'idle'} className="w-full p-2.5 text-dark border border-gray-300 rounded-md appearance-none bg-white focus:ring-2 focus:ring-primary-dark disabled:bg-gray-100">
        {examples.map((ex, i) => <option key={i} value={i}>{ex.title}</option>)}
      </select>
       <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
      </div>
    </div>
  </div>
);

const CodePanel: React.FC<{
    exampleTitle: string;
    code: string;
    variables: Record<string, number>;
    onVariableChange: (name: string, value: string) => void;
    isLocked: boolean;
}> = ({ exampleTitle, code, variables, onVariableChange, isLocked }) => (
    <div className="flex flex-col bg-white rounded-lg shadow-lg h-full">
        <div className="p-4 border-b border-gray-200">
            <h2 className="text-xl font-bold text-dark">{exampleTitle}</h2>
        </div>
        <div className="font-mono text-sm p-4 bg-gray-50 overflow-auto flex-1 text-gray-700 whitespace-pre-wrap">
            {code.trim()}
        </div>
        <div className="p-4 border-t border-gray-200">
            <h3 className="font-semibold mb-2 text-dark">Interactive Variables</h3>
            <div className="space-y-2">
                {Object.entries(variables).map(([name, value]) => (
                    <div key={name} className="flex items-center">
                        <label className="w-16 font-mono text-gray-600">{`int ${name}`}</label>
                        <input
                            type="number"
                            value={value}
                            disabled={isLocked}
                            onChange={(e) => onVariableChange(name, e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-dark focus:border-primary-dark transition disabled:bg-gray-100"
                        />
                    </div>
                ))}
            </div>
        </div>
    </div>
);

const FlowchartNode: React.FC<{
    block: ConditionalBlock;
    state: AnimationState;
    vars: Record<string, number>;
}> = ({ block, state, vars }) => {
    const isEvaluating = state.evaluatingNodeId === block.id;
    const isExecuted = state.executedNodeId === block.id;
    const wasOnPath = state.path.includes(block.id);
    const evaluationText = block.condition ? `${block.condition}  ->  ${evaluateCondition(block.condition, vars)}` : '';
    
    let bgColor = 'bg-white';
    let borderColor = 'border-gray-300';
    let textColor = 'text-gray-800';
    if (isExecuted) {
        bgColor = 'bg-primary-light';
        borderColor = 'border-primary';
        textColor = 'text-primary-dark';
    } else if (wasOnPath) {
        borderColor = 'border-primary';
    }

    const nodeTypeStyles = {
        'if': 'bg-blue-100 text-blue-800',
        'else if': 'bg-yellow-100 text-yellow-800',
        'else': 'bg-gray-100 text-gray-800',
    }

    return (
        <div className={`rounded-lg shadow-md border-2 transition-all duration-300 ${borderColor} ${bgColor}`}>
            <div className="p-3 relative group">
                <div className={`absolute top-2 right-2 px-2 py-1 text-xs font-bold rounded ${nodeTypeStyles[block.type]}`}>
                    {block.type}
                </div>
                {block.condition && (
                    <p className={`font-mono font-bold text-lg mb-2 pr-16 ${textColor}`}>
                       {block.condition}
                    </p>
                )}
                 {isEvaluating && block.condition && (
                    <div className="absolute top-0 left-0 w-full h-full bg-primary/20 rounded-lg animate-pulse" />
                )}
                {isEvaluating && state.evaluationResult !== null && (
                     <div className={`absolute -top-4 px-2 py-1 text-sm font-semibold text-white rounded-full ${state.evaluationResult ? 'bg-green-500' : 'bg-red-500'}`}>
                        {state.evaluationResult.toString()}
                    </div>
                )}
                <div className="mt-2 p-3 bg-gray-50 rounded font-mono text-sm text-gray-600">
                    <pre><code>{`{\n  ${extractPrintf(block.body)}\n}`}</code></pre>
                </div>

                {block.condition && (
                    <div className="hidden group-hover:block absolute z-10 p-2 text-sm text-white bg-dark rounded-md -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap">
                        {evaluationText}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-dark"></div>
                    </div>
                )}
            </div>
        </div>
    );
};

const Flowchart: React.FC<{ 
    structure: ConditionalBlock[]; 
    animationState: AnimationState;
    variableValues: Record<string, number>;
}> = ({ structure, animationState, variableValues }) => (
    <div className="flex-1 p-6 space-y-2 flex flex-col items-center">
        {structure.map((block, index) => (
            <React.Fragment key={block.id}>
                {index > 0 && (
                    <div className="h-8 w-1 bg-gray-300 relative">
                        {animationState.path.includes(block.id) && (
                           <div className="absolute top-0 left-0 h-full w-full bg-primary/50"/>
                        )}
                        {animationState.evaluatingNodeId === block.id && (
                           <div key={block.id} className="absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-primary rounded-full animate-flow-down"/>
                        )}
                        {animationState.evaluatingNodeId === structure[index-1].id && animationState.evaluationResult === false && (
                            <div className="absolute top-1/2 -translate-y-1/2 -left-10 px-2 py-1 text-sm font-bold text-white bg-red-500 rounded-md">
                                FALSE
                            </div>
                        )}
                    </div>
                )}
                <div className="w-full max-w-md animate-fadeIn" style={{ animationDelay: `${index * 100}ms` }}>
                    <FlowchartNode block={block} state={animationState} vars={variableValues} />
                </div>
            </React.Fragment>
        ))}
    </div>
);

const ExplanationPanel: React.FC<{ text: string }> = ({ text }) => (
    <div className="p-4 m-6 mb-0 bg-blue-50 border-l-4 border-blue-400 text-blue-800 rounded-r-lg shadow-sm">
        <div className="flex items-center">
            <InfoIcon className="w-6 h-6 mr-3 text-blue-400"/>
            <div>
                <p className="font-bold">Explanation</p>
                <p className="mt-1 text-sm">{text}</p>
            </div>
        </div>
    </div>
);

const Terminal: React.FC<{ output: string[] }> = ({ output }) => (
    <div className="h-32 bg-dark text-white font-mono p-4 rounded-b-lg shadow-inner mt-auto">
        <div className="flex items-center mb-2">
            <TerminalIcon className="w-5 h-5 mr-2 text-green-400"/>
            <h3 className="font-semibold text-green-400">OUTPUT</h3>
        </div>
        <div className="pl-2">
          {output.map((line, i) => (
            <p key={i} className="animate-fadeIn" style={{ animationDelay: `${i * 100}ms` }}>
                <span className="text-gray-400 mr-2">&gt;</span>{line}
            </p>
          ))}
        </div>
    </div>
);


// --- MAIN APP COMPONENT ---

export default function App() {
    const [exampleIndex, setExampleIndex] = useState(0);
    const [code, setCode] = useState(EXAMPLES[exampleIndex].code);
    const [animationStatus, setAnimationStatus] = useState<AnimationStatus>('idle');
    const [animationStep, setAnimationStep] = useState(0);
    const [animationSequence, setAnimationSequence] = useState<AnimationStep[]>([]);
    const [terminalOutput, setTerminalOutput] = useState<string[]>([]);
    const [explanation, setExplanation] = useState("Select an example, adjust variables, and click 'Start' to begin.");
    const [animationState, setAnimationState] = useState<AnimationState>({
        evaluatingNodeId: null,
        evaluationResult: null,
        executedNodeId: null,
        path: [],
    });

    const parsedCode = useMemo(() => parseCCode(code), [code]);

    const [variableValues, setVariableValues] = useState<Record<string, number>>(() => {
        const initialVars: Record<string, number> = {};
        parsedCode.variables.forEach(v => { initialVars[v.name] = v.value; });
        return initialVars;
    });

    const handleReset = useCallback(() => {
        setAnimationStatus('idle');
        setAnimationStep(0);
        setAnimationSequence([]);
        setTerminalOutput([]);
        setExplanation("Select an example, adjust variables, and click 'Start' to begin.");
        setAnimationState({
            evaluatingNodeId: null,
            evaluationResult: null,
            executedNodeId: null,
            path: [],
        });
    }, []);

    useEffect(() => {
        const newCode = EXAMPLES[exampleIndex].code;
        setCode(newCode);
        const newParsedCode = parseCCode(newCode);
        const initialVars: Record<string, number> = {};
        newParsedCode.variables.forEach(v => { initialVars[v.name] = v.value; });
        setVariableValues(initialVars);
        handleReset();
    }, [exampleIndex, handleReset]);

    const handleVariableChange = (name: string, value: string) => {
        const numValue = parseInt(value, 10);
        setVariableValues(prev => ({ ...prev, [name]: isNaN(numValue) ? 0 : numValue }));
    };

    const handleExampleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setExampleIndex(parseInt(e.target.value, 10));
    };

    const processStep = useCallback((stepIndex: number, sequence: AnimationStep[]) => {
        const step = sequence[stepIndex];
        if (!step) return;

        setExplanation(step.explanation);

        switch (step.type) {
            case 'EVALUATE_START':
                setAnimationState(prev => ({
                    ...prev,
                    evaluatingNodeId: step.nodeId,
                    evaluationResult: null,
                    executedNodeId: null,
                    path: [...new Set([...prev.path, step.nodeId])]
                }));
                break;
            case 'EVALUATE_END':
                setAnimationState(prev => ({ ...prev, evaluatingNodeId: step.nodeId, evaluationResult: step.result }));
                if (step.result === false && sequence[stepIndex + 1]?.type !== 'EXECUTE') {
                     setAnimationState(prev => ({ ...prev, evaluatingNodeId: null }));
                }
                break;
            case 'EXECUTE':
                setAnimationState(prev => ({ ...prev, evaluatingNodeId: null, evaluationResult: null, executedNodeId: step.nodeId }));
                const output = extractPrintf(step.body);
                if (output) setTerminalOutput([output]);
                break;
            case 'END':
                setAnimationState(prev => ({ ...prev, evaluatingNodeId: null, evaluationResult: null }));
                setAnimationStatus('finished');
                break;
        }
    }, []);

    const handleStart = useCallback(() => {
        handleReset();
        const sequence: AnimationStep[] = [];
        let pathTaken = false;

        for (const block of parsedCode.structure) {
            if (pathTaken) continue;

            if (block.type === 'if' || block.type === 'else if') {
                const condition = block.condition!;
                sequence.push({ type: 'EVALUATE_START', nodeId: block.id, condition, explanation: `Evaluating condition: \`${condition}\`.` });
                const result = evaluateCondition(condition, variableValues);
                sequence.push({ type: 'EVALUATE_END', nodeId: block.id, result, explanation: `The condition \`${condition}\` evaluates to ${result}.` });

                if (result) {
                    sequence.push({ type: 'EXECUTE', nodeId: block.id, body: block.body, explanation: `Condition was true. Executing the code inside this block.` });
                    pathTaken = true;
                }
            } else {
                sequence.push({ type: 'EXECUTE', nodeId: block.id, body: block.body, explanation: `All previous conditions were false. Executing the 'else' block.`});
                pathTaken = true;
            }
        }
        
        sequence.push({ type: 'END', explanation: pathTaken ? 'The conditional logic has completed.' : 'No conditions were met and no "else" block was found.' });
        
        setAnimationSequence(sequence);
        setAnimationStatus('running');
        setAnimationStep(0);
        processStep(0, sequence);
    }, [handleReset, parsedCode.structure, variableValues, processStep]);

    const handleNextStep = useCallback(() => {
        const nextStepIndex = animationStep + 1;
        if (nextStepIndex < animationSequence.length) {
            setAnimationStep(nextStepIndex);
            processStep(nextStepIndex, animationSequence);
        }
    }, [animationStep, animationSequence, processStep]);

    return (
        <div className="min-h-screen bg-gray-100 p-4 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-4xl font-extrabold text-dark tracking-tight">C Conditional Structure</h1>
                <p className="mt-2 text-lg text-gray-600">An interactive guide to `if`, `else if`, and `else` logic flow.</p>
            </header>
            <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
                <div className="flex flex-col">
                    <CodePanel
                        exampleTitle={EXAMPLES[exampleIndex].title}
                        code={code}
                        variables={variableValues}
                        onVariableChange={handleVariableChange}
                        isLocked={animationStatus !== 'idle'}
                    />
                     <Controls
                        onStart={handleStart}
                        onNextStep={handleNextStep}
                        onReset={handleReset}
                        onExampleChange={handleExampleChange}
                        status={animationStatus}
                        examples={EXAMPLES}
                        currentExampleIndex={exampleIndex}
                    />
                </div>
                <div className="flex flex-col bg-white rounded-lg shadow-lg">
                    <Flowchart structure={parsedCode.structure} animationState={animationState} variableValues={variableValues} />
                    <ExplanationPanel text={explanation} />
                    <Terminal output={terminalOutput} />
                </div>
            </main>
            <footer className="text-center mt-8 text-gray-500 text-sm">
                <p className="mt-1 font-semibold">Created by: Sheeraz Iqbal</p>
            </footer>
        </div>
    );
}