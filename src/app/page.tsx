'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  Character,
  EmotionAnalysisResponse,
} from '@/lib/types';
import type { MusicParams } from '@/lib/audio-synthesizer';
import { MoodSynthesizer, type SynthState } from '@/lib/audio-synthesizer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const SAMPLE_TEXT = `林黛玉站在潇湘馆的窗前，望着窗外淅淅沥沥的秋雨，心中涌起一阵难以名状的愁绪。紫鹃端着一碗燕窝粥走进来，见她眼眶微红，轻声道："姑娘，该用些东西了。"

黛玉接过粥碗，却并不喝，只低声吟道："秋花惨淡秋草黄，耿耿秋灯秋夜长。"

宝玉撑着伞从外面走来，衣襟上沾着雨水。他见黛玉在窗前，便停下脚步，道："妹妹，我来看你了。前儿个得了几本好书，想拿来给你解闷。"

黛玉微微一笑，那笑容却如昙花一现般转瞬即逝。她道："难为你想着。只是我这身子，怕是无福消受了。"

宝玉听罢，心中一酸，却不知如何安慰，只呆呆地站在那里。薛宝钗遣莺儿送来一包药材，附信写道："颦儿妹妹，听闻你近日咳嗽加重，这是我家配的药，望妹妹保重身体。"`;

type WorkflowStep = 'input' | 'characters' | 'analysis' | 'music';

export default function Home() {
  const [step, setStep] = useState<WorkflowStep>('input');
  const [novelText, setNovelText] = useState('');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<string>('');
  const [analysis, setAnalysis] = useState<EmotionAnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [synthState, setSynthState] = useState<SynthState>({
    isPlaying: false,
    currentTime: 0,
    duration: 30,
  });
  const synthesizerRef = useRef<MoodSynthesizer | null>(null);

  useEffect(() => {
    const synth = new MoodSynthesizer();
    synth.onStateChange(setSynthState);
    synthesizerRef.current = synth;
    return () => synth.destroy();
  }, []);

  const identifyCharacters = useCallback(async () => {
    if (!novelText.trim()) return;
    setIsLoading(true);
    setLoadingStep('正在识别小说中的人物...');

    try {
      const res = await fetch('/api/analyze/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: novelText }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setCharacters(data.characters);
      setStep('characters');
    } catch (err) {
      console.error(err);
      alert('人物识别失败，请重试');
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  }, [novelText]);

  const analyzeCharacter = useCallback(async (charName: string) => {
    setSelectedCharacter(charName);
    setIsLoading(true);
    setLoadingStep(`正在分析"${charName}"的性格与情绪...`);

    try {
      const res = await fetch('/api/analyze/emotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: novelText, character: charName }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAnalysis(data);
      setStep('analysis');
    } catch (err) {
      console.error(err);
      alert('情绪分析失败，请重试');
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  }, [novelText]);

  const playMusic = useCallback(() => {
    if (!analysis?.music) return;
    const synth = synthesizerRef.current;
    if (!synth) return;

    if (synthState.isPlaying) {
      synth.stop();
    } else {
      synth.play(analysis.music as MusicParams);
    }
  }, [analysis, synthState.isPlaying]);

  const resetWorkflow = useCallback(() => {
    setStep('input');
    setCharacters([]);
    setSelectedCharacter('');
    setAnalysis(null);
    synthesizerRef.current?.stop();
  }, []);

  const stepIndex = { input: 0, characters: 1, analysis: 2, music: 3 };
  const progressValue = (stepIndex[step] / 3) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0e1a] via-[#111827] to-[#0f172a] text-[#f5f0e8]">
      {/* Header */}
      <header className="border-b border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#d4a574] to-[#6366f1] flex items-center justify-center text-white font-bold text-sm">
              墨
            </div>
            <div>
              <h1 className="text-lg font-serif font-semibold text-[#d4a574]">
                墨韵 MoYun
              </h1>
              <p className="text-xs text-[#f5f0e8]/50">
                小说人物情绪音乐生成器
              </p>
            </div>
          </div>
          {step !== 'input' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetWorkflow}
              className="text-[#f5f0e8]/60 hover:text-[#d4a574] hover:bg-[rgba(212,165,116,0.1)]"
            >
              重新开始
            </Button>
          )}
        </div>
      </header>

      {/* Progress bar */}
      <div className="mx-auto max-w-5xl px-6 pt-6">
        <div className="flex items-center gap-4 mb-2">
          {(['input', 'characters', 'analysis', 'music'] as WorkflowStep[]).map(
            (s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-all duration-300 ${
                    stepIndex[step] >= i
                      ? 'bg-[#d4a574] text-[#0a0e1a]'
                      : 'bg-[rgba(212,165,116,0.15)] text-[#f5f0e8]/40'
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={`text-xs hidden sm:block ${
                    stepIndex[step] >= i
                      ? 'text-[#d4a574]'
                      : 'text-[#f5f0e8]/40'
                  }`}
                >
                  {['输入文本', '识别人物', '分析情绪', '生成音乐'][i]}
                </span>
                {i < 3 && (
                  <div className="flex-1 h-px bg-[rgba(212,165,116,0.15)]">
                    <div
                      className="h-full bg-[#d4a574] transition-all duration-500"
                      style={{
                        width:
                          stepIndex[step] > i
                            ? '100%'
                            : stepIndex[step] === i
                              ? '50%'
                              : '0%',
                      }}
                    />
                  </div>
                )}
              </div>
            )
          )}
        </div>
        <Progress value={progressValue} className="h-0.5" />
      </div>

      {/* Main content */}
      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Loading overlay */}
        {isLoading && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0e1a]/80 backdrop-blur-sm">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full border-2 border-[#d4a574]/30 border-t-[#d4a574] animate-spin" />
              <p className="text-[#d4a574] font-serif text-lg animate-pulse">
                {loadingStep}
              </p>
            </div>
          </div>
        )}

        {/* Step 1: Input */}
        {step === 'input' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <Card className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="font-serif text-[#d4a574] text-xl">
                  输入小说片段
                </CardTitle>
                <p className="text-sm text-[#f5f0e8]/60">
                  粘贴一段包含人物描写和情节的小说文本，系统将自动识别其中的人物角色
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="在此粘贴小说片段...&#10;&#10;例如：林黛玉站在潇湘馆的窗前，望着窗外淅淅沥沥的秋雨..."
                  value={novelText}
                  onChange={(e) => setNovelText(e.target.value)}
                  className="min-h-[300px] bg-[rgba(10,14,26,0.6)] border-[rgba(212,165,116,0.2)] text-[#f5f0e8] placeholder:text-[#f5f0e8]/30 font-serif leading-relaxed resize-none focus:border-[#d4a574]/50 focus:ring-[#d4a574]/20"
                />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#f5f0e8]/40">
                    已输入 {novelText.length} 字
                  </p>
                  <div className="flex gap-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setNovelText(SAMPLE_TEXT)}
                      className="text-[#6366f1] hover:text-[#6366f1] hover:bg-[rgba(99,102,241,0.1)]"
                    >
                      使用示例文本
                    </Button>
                    <Button
                      onClick={identifyCharacters}
                      disabled={novelText.trim().length < 10}
                      className="bg-gradient-to-r from-[#d4a574] to-[#c49560] text-[#0a0e1a] hover:from-[#d4a574]/90 hover:to-[#c49560]/90 disabled:opacity-40 font-medium"
                    >
                      开始分析
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 2: Character selection */}
        {step === 'characters' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-serif text-[#d4a574]">
                识别到的人物角色
              </h2>
              <p className="text-sm text-[#f5f0e8]/60">
                点击选择要分析的人物，系统将深入分析其性格特质与情绪状态
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {characters.map((char) => (
                <Card
                  key={char.name}
                  className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm cursor-pointer hover:border-[#d4a574]/50 hover:shadow-lg hover:shadow-[#d4a574]/5 transition-all duration-300 hover:-translate-y-1 group"
                  onClick={() => analyzeCharacter(char.name)}
                >
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-serif font-semibold text-[#f5f0e8] group-hover:text-[#d4a574] transition-colors">
                        {char.name}
                      </h3>
                      <Badge
                        variant="secondary"
                        className="bg-[rgba(99,102,241,0.15)] text-[#6366f1] border-[rgba(99,102,241,0.3)] text-xs"
                      >
                        {char.role}
                      </Badge>
                    </div>
                    <p className="text-sm text-[#f5f0e8]/60 leading-relaxed">
                      {char.description}
                    </p>
                    <div className="pt-2 flex items-center text-xs text-[#d4a574]/70 group-hover:text-[#d4a574] transition-colors">
                      <span>点击分析此人物</span>
                      <svg
                        className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {characters.length === 0 && (
              <div className="text-center py-12">
                <p className="text-[#f5f0e8]/40">
                  未识别到人物角色，请尝试更丰富的文本
                </p>
                <Button
                  variant="ghost"
                  className="mt-4 text-[#d4a574]"
                  onClick={resetWorkflow}
                >
                  返回修改
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Analysis results */}
        {step === 'analysis' && analysis && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-serif text-[#d4a574]">
                {analysis.character} 的情绪画像
              </h2>
              <p className="text-sm text-[#f5f0e8]/60">
                基于小说文本的性格特质与情绪状态分析
              </p>
            </div>

            {/* Analysis text */}
            <Card className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
              <CardContent className="pt-6">
                <p className="text-[#f5f0e8]/80 leading-relaxed font-serif">
                  {analysis.analysis}
                </p>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Personality radar */}
              <Card className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="font-serif text-[#d4a574] text-base">
                    性格特质 (大五人格)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(analysis.personality).map(([key, value]) => {
                    const labels: Record<string, string> = {
                      openness: '开放性',
                      conscientiousness: '尽责性',
                      extraversion: '外向性',
                      agreeableness: '宜人性',
                      neuroticism: '情绪敏感度',
                    };
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-[#f5f0e8]/70">
                            {labels[key] || key}
                          </span>
                          <span className="text-[#d4a574]">{value}</span>
                        </div>
                        <div className="h-2 bg-[rgba(212,165,116,0.1)] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#d4a574] transition-all duration-1000"
                            style={{ width: `${value}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Emotion state */}
              <Card className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="font-serif text-[#d4a574] text-base">
                    情绪状态
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-3">
                    <Badge className="bg-[rgba(212,165,116,0.15)] text-[#d4a574] border-[rgba(212,165,116,0.3)] text-sm px-3 py-1">
                      {analysis.emotions.primary}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-[rgba(99,102,241,0.3)] text-[#6366f1] text-sm px-3 py-1"
                    >
                      {analysis.emotions.secondary}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#f5f0e8]/70">情绪强度</span>
                        <span className="text-[#d4a574]">
                          {analysis.emotions.intensity}%
                        </span>
                      </div>
                      <div className="h-2 bg-[rgba(212,165,116,0.1)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#d4a574] to-[#ef4444] transition-all duration-1000"
                          style={{
                            width: `${analysis.emotions.intensity}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#f5f0e8]/70">情绪极性</span>
                        <span className="text-[#d4a574]">
                          {analysis.emotions.valence > 0 ? '正面' : analysis.emotions.valence < 0 ? '负面' : '中性'}{' '}
                          ({analysis.emotions.valence})
                        </span>
                      </div>
                      <div className="h-2 bg-[rgba(212,165,116,0.1)] rounded-full overflow-hidden relative">
                        <div className="absolute left-1/2 top-0 w-px h-full bg-[#f5f0e8]/20" />
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ${
                            analysis.emotions.valence >= 0
                              ? 'bg-gradient-to-r from-[#f5f0e8]/20 to-[#d4a574] ml-[50%]'
                              : 'bg-gradient-to-l from-[#f5f0e8]/20 to-[#6366f1] mr-[50%]'
                          }`}
                          style={{
                            width: `${Math.abs(analysis.emotions.valence) * 50}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#f5f0e8]/70">激活度</span>
                        <span className="text-[#d4a574]">
                          {analysis.emotions.arousal}%
                        </span>
                      </div>
                      <div className="h-2 bg-[rgba(212,165,116,0.1)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#ec4899] transition-all duration-1000"
                          style={{
                            width: `${analysis.emotions.arousal}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Music parameters */}
            <Card className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="font-serif text-[#d4a574] text-base">
                  音乐参数映射
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-[#f5f0e8]/70 font-serif italic">
                  &ldquo;{analysis.music.description}&rdquo;
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: '速度', value: `${analysis.music.tempo} BPM` },
                    { label: '调性', value: analysis.music.key },
                    { label: '拍号', value: analysis.music.timeSignature },
                    { label: '力度', value: analysis.music.dynamics },
                    { label: '织体', value: analysis.music.texture },
                    { label: '风格', value: analysis.music.genre },
                    { label: '调式', value: analysis.music.mode },
                    { label: '音阶', value: analysis.music.scale },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="bg-[rgba(10,14,26,0.5)] rounded-lg p-3 border border-[rgba(212,165,116,0.1)]"
                    >
                      <p className="text-xs text-[#f5f0e8]/40 mb-1">
                        {item.label}
                      </p>
                      <p className="text-sm text-[#d4a574] font-medium">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {analysis.music.instruments.map((inst) => (
                    <Badge
                      key={inst}
                      variant="outline"
                      className="border-[rgba(212,165,116,0.3)] text-[#d4a574]/80 text-xs"
                    >
                      {inst}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Generate music button */}
            <div className="text-center space-y-4">
              <Button
                onClick={() => {
                  setStep('music');
                  setTimeout(() => playMusic(), 300);
                }}
                className="bg-gradient-to-r from-[#d4a574] to-[#6366f1] text-white hover:from-[#d4a574]/90 hover:to-[#6366f1]/90 px-8 py-6 text-lg font-serif shadow-lg shadow-[#d4a574]/20"
              >
                生成专属音乐
              </Button>
              <div className="flex gap-3 justify-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep('characters')}
                  className="text-[#f5f0e8]/60"
                >
                  选择其他人物
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Music player */}
        {step === 'music' && analysis && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-serif text-[#d4a574]">
                {analysis.character} 的专属旋律
              </h2>
              <p className="text-sm text-[#f5f0e8]/60">
                基于性格与情绪分析生成的音乐
              </p>
            </div>

            {/* Music player card */}
            <Card className="bg-[rgba(30,35,50,0.8)] border-[rgba(212,165,116,0.15)] backdrop-blur-sm">
              <CardContent className="pt-8 pb-8 space-y-6">
                {/* Visualizer */}
                <div className="flex items-center justify-center h-32">
                  <AudioVisualizer isPlaying={synthState.isPlaying} />
                </div>

                {/* Controls */}
                <div className="flex flex-col items-center gap-4">
                  <Button
                    onClick={playMusic}
                    className={`w-16 h-16 rounded-full ${
                      synthState.isPlaying
                        ? 'bg-[rgba(99,102,241,0.2)] border-2 border-[#6366f1] text-[#6366f1]'
                        : 'bg-gradient-to-r from-[#d4a574] to-[#c49560] text-[#0a0e1a]'
                    } hover:scale-105 transition-transform`}
                  >
                    {synthState.isPlaying ? (
                      <svg
                        className="w-6 h-6"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <rect x="6" y="4" width="4" height="16" />
                        <rect x="14" y="4" width="4" height="16" />
                      </svg>
                    ) : (
                      <svg
                        className="w-6 h-6 ml-1"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <polygon points="5,3 19,12 5,21" />
                      </svg>
                    )}
                  </Button>

                  {/* Progress */}
                  <div className="w-full max-w-md space-y-2">
                    <div className="h-1 bg-[rgba(212,165,116,0.1)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#d4a574] to-[#6366f1] rounded-full transition-all duration-200"
                        style={{
                          width: synthState.isPlaying
                            ? `${(synthState.currentTime / synthState.duration) * 100}%`
                            : '0%',
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#f5f0e8]/40">
                      <span>{formatTime(synthState.currentTime)}</span>
                      <span>{formatTime(synthState.duration)}</span>
                    </div>
                  </div>
                </div>

                {/* Music info */}
                <div className="text-center space-y-2 pt-4 border-t border-[rgba(212,165,116,0.1)]">
                  <p className="text-[#d4a574] font-serif text-lg">
                    {analysis.music.mood}
                  </p>
                  <p className="text-sm text-[#f5f0e8]/50">
                    {analysis.music.description}
                  </p>
                  <div className="flex justify-center gap-4 text-xs text-[#f5f0e8]/40 pt-2">
                    <span>{analysis.music.key}</span>
                    <span>|</span>
                    <span>{analysis.music.tempo} BPM</span>
                    <span>|</span>
                    <span>{analysis.music.genre}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Analysis summary */}
            <Card className="bg-[rgba(30,35,50,0.6)] border-[rgba(212,165,116,0.1)] backdrop-blur-sm">
              <CardContent className="pt-6">
                <h3 className="text-sm font-medium text-[#d4a574] mb-3">
                  分析摘要
                </h3>
                <p className="text-sm text-[#f5f0e8]/60 leading-relaxed">
                  {analysis.analysis}
                </p>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-center gap-4">
              <Button
                variant="ghost"
                onClick={() => setStep('characters')}
                className="text-[#f5f0e8]/60 border-[rgba(212,165,116,0.2)]"
              >
                分析其他人物
              </Button>
              <Button
                variant="ghost"
                onClick={resetWorkflow}
                className="text-[#d4a574] border-[rgba(212,165,116,0.2)]"
              >
                分析新文本
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[rgba(212,165,116,0.1)] mt-12">
        <div className="mx-auto max-w-5xl px-6 py-4 text-center">
          <p className="text-xs text-[#f5f0e8]/30">
            墨韵 MoYun - 将文字中的情感转化为可聆听的旋律
          </p>
        </div>
      </footer>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function AudioVisualizer({ isPlaying }: { isPlaying: boolean }) {
  const bars = 24;
  return (
    <div className="flex items-end justify-center gap-[3px] h-24">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full transition-all ${
            isPlaying
              ? 'bg-gradient-to-t from-[#d4a574] to-[#6366f1]'
              : 'bg-[rgba(212,165,116,0.15)]'
          }`}
          style={{
            height: isPlaying
              ? `${20 + Math.sin(i * 0.5) * 30 + (i % 7) * 3}%`
              : '15%',
            animationName: isPlaying ? 'audioBar' : 'none',
	    animationDuration: isPlaying
 	 	? `${0.5 + (i % 5) * 0.15}s`
  		: '0s',
	    animationTimingFunction: 'ease-in-out',
       	    animationIterationCount: isPlaying ? 'infinite' : '1',
	    animationDirection: 'alternate',
	    animationDelay: `${i * 0.05}s`,
          }}
        />
      ))}
    </div>
  );
}
