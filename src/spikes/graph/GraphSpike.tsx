import { forceCenter, forceLink, forceManyBody, forceSimulation, type SimulationLinkDatum, type SimulationNodeDatum } from 'd3-force';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Path, Text } from 'react-native-svg';

import { Action, Result, Row } from '../SpikeControls';
import { cloneGraph, dictionaryTypes, graphFixture, graphSizes, type DictionaryType, type GraphNode, type GraphSize } from './data';

type PositionedNode = GraphNode & SimulationNodeDatum;
type PositionedLink = SimulationLinkDatum<PositionedNode>;
type Layout = {
  nodes: PositionedNode[];
  edgePath: string;
  links: number;
  startedAt: number;
  cpuMs: number;
  layoutMs: number;
};

const colors = { CONCEPT: '#236cac', COMMAND: '#bf5b18', FILE: '#28765b' };
const radius = 5;
const sizes = Object.keys(graphSizes) as GraphSize[];

export function GraphSpike() {
  const [size, setSize] = useState<GraphSize>('small');
  const [type, setType] = useState<DictionaryType>();
  const [sample, setSample] = useState(0);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [layout, setLayout] = useState<Layout>();
  const [firstMs, setFirstMs] = useState<number>();
  const [selection, setSelection] = useState<{ node: PositionedNode; startedAt: number }>();
  const selected = selection?.node;
  const [tapMs, setTapMs] = useState<number>();
  const [frames, setFrames] = useState('');
  const [foreground, setForeground] = useState(() => AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const [sampling, setSampling] = useState(false);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoom = useSharedValue(1);
  const panOrigin = useSharedValue({ x: 0, y: 0 });
  const pinchOrigin = useSharedValue({ x: 0, y: 0, zoom: 1 });
  const panning = useSharedValue(false);
  const pinching = useSharedValue(false);
  const frameTimes = useSharedValue<number[]>([]);

  const reset = useCallback(() => {
    x.set(0);
    y.set(0);
    zoom.set(1);
  }, [x, y, zoom]);

  const clearLayout = useCallback(() => {
    setLayout(undefined);
    setFirstMs(undefined);
    setSelection(undefined);
    setTapMs(undefined);
    setFrames('');
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      setForeground(status === 'active');
      if (status !== 'active') {
        setSampling(false);
        clearLayout();
      }
    });
    return () => subscription.remove();
  }, [clearLayout]);

  useEffect(() => {
    const { width, height } = viewport;
    if (!width || !height || !foreground) return;
    reset();
    const startedAt = performance.now();
    const { nodes: sourceNodes, links: sourceLinks } = cloneGraph(graphFixture(size), type);
    const nodes: PositionedNode[] = sourceNodes;
    const links: PositionedLink[] = sourceLinks;
    const density = Math.sqrt(nodes.length / 60);
    const simulation = forceSimulation<PositionedNode, PositionedLink>(nodes).stop()
      .force('charge', forceManyBody<PositionedNode>().strength(-26 / density))
      .force('edges', forceLink<PositionedNode, PositionedLink>(links).id(node => node.id).distance(23 / density))
      .force('center', forceCenter(width / 2, height / 2));

    let frame = 0;
    let iterations = 0;
    let cpuMs = performance.now() - startedAt;

    function advance() {
      const stepStartedAt = performance.now();
      const batch = nodes.length > 250 ? 6 : 12;
      simulation.tick(batch);
      iterations += batch;
      cpuMs += performance.now() - stepStartedAt;
      if (iterations < 72) {
        frame = requestAnimationFrame(advance);
        return;
      }

      const extentX = Math.max(1, ...nodes.map(node => Math.abs((node.x ?? 0) - width / 2)));
      const extentY = Math.max(1, ...nodes.map(node => Math.abs((node.y ?? 0) - height / 2)));
      const fit = Math.min(1, width * 0.43 / extentX, height * 0.43 / extentY);
      for (const node of nodes) {
        node.x = width / 2 + ((node.x ?? 0) - width / 2) * fit;
        node.y = height / 2 + ((node.y ?? 0) - height / 2) * fit;
      }
      const edgePath = links.map(link => {
        const source = link.source as PositionedNode;
        const target = link.target as PositionedNode;
        return 'M' + source.x + ',' + source.y + 'L' + target.x + ',' + target.y;
      }).join('');
      setLayout({ nodes, edgePath, links: links.length, startedAt, cpuMs, layoutMs: performance.now() - startedAt });
    }

    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      simulation.stop();
    };
  }, [foreground, reset, sample, size, type, viewport]);

  useEffect(() => {
    if (!layout) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setFirstMs(Math.round(performance.now() - layout.startedAt)));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [layout]);

  useEffect(() => {
    if (!selection) return;
    const frame = requestAnimationFrame(() => setTapMs(Math.round(performance.now() - selection.startedAt)));
    return () => cancelAnimationFrame(frame);
  }, [selection]);

  const pick = useCallback((pointX: number, pointY: number, scale: number) => {
    if (!layout) return;
    const startedAt = performance.now();
    let nearest: PositionedNode | undefined;
    let distanceSquared = Math.max(radius + 2, 17 / scale) ** 2;
    for (const node of layout.nodes) {
      const distance = (pointX - (node.x ?? 0)) ** 2 + (pointY - (node.y ?? 0)) ** 2;
      if (distance <= distanceSquared) {
        distanceSquared = distance;
        nearest = node;
      }
    }
    setSelection(nearest && { node: nearest, startedAt });
    if (!nearest) setTapMs(undefined);
  }, [layout]);

  const recordFrames = useCallback((samples: number[], scale: number) => {
    if (!samples.length) return;
    const sorted = [...samples].sort((a, b) => a - b);
    const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
    setFrames('p95 ' + p95.toFixed(1) + ' ms · ' + sorted.length + ' frames · zoom ' + scale.toFixed(2));
  }, []);

  const monitor = useFrameCallback(({ timeSincePreviousFrame }) => {
    if ((panning.get() || pinching.get()) && timeSincePreviousFrame !== null && frameTimes.get().length < 600) {
      frameTimes.modify(samples => {
        samples.push(timeSincePreviousFrame);
        return samples;
      });
    }
  }, false);

  useEffect(() => {
    monitor.setActive(sampling);
    return () => monitor.setActive(false);
  }, [monitor, sampling]);

  const gesture = useMemo(() => {
    function startSample() {
      'worklet';
      if (!panning.get() && !pinching.get()) {
        frameTimes.set([]);
        scheduleOnRN(setSampling, true);
      }
    }
    function finishSample() {
      'worklet';
      if (!panning.get() && !pinching.get()) {
        scheduleOnRN(setSampling, false);
        scheduleOnRN(recordFrames, frameTimes.get(), zoom.get());
      }
    }
    const pan = Gesture.Pan().maxPointers(1).averageTouches(true)
      .onStart(() => {
        startSample();
        panning.set(true);
        panOrigin.set({ x: x.get(), y: y.get() });
      })
      .onUpdate(event => {
        if (pinching.get() || event.numberOfPointers !== 1) return;
        x.set(panOrigin.get().x + event.translationX);
        y.set(panOrigin.get().y + event.translationY);
      })
      .onFinalize(() => {
        if (!panning.get()) return;
        panning.set(false);
        finishSample();
      });
    const pinch = Gesture.Pinch()
      .onStart(event => {
        startSample();
        pinching.set(true);
        pinchOrigin.set({ x: (event.focalX - x.get()) / zoom.get(), y: (event.focalY - y.get()) / zoom.get(), zoom: zoom.get() });
      })
      .onUpdate(event => {
        const origin = pinchOrigin.get();
        const scale = Math.min(5, Math.max(0.4, origin.zoom * event.scale));
        zoom.set(scale);
        x.set(event.focalX - origin.x * scale);
        y.set(event.focalY - origin.y * scale);
      })
      .onFinalize(() => {
        if (!pinching.get()) return;
        pinching.set(false);
        finishSample();
      });
    const tap = Gesture.Tap().maxDistance(9).onEnd((event, success) => {
      if (!success) return;
      scheduleOnRN(pick, (event.x - x.get()) / zoom.get(), (event.y - y.get()) / zoom.get(), zoom.get());
    });
    return Gesture.Simultaneous(pan, pinch, tap);
  }, [frameTimes, panOrigin, panning, pick, pinchOrigin, pinching, recordFrames, x, y, zoom]);

  const transform = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: zoom.get() }],
  }));

  function resize(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (viewport.width === width && viewport.height === height) return;
    clearLayout();
    setViewport({ width, height });
  }

  return (
    <View style={styles.container}>
      <Row>
        {sizes.map(item => <Action key={item} label={item} active={size === item} onPress={() => { if (size !== item) { clearLayout(); setSize(item); } }} />)}
        <Action label="다시 측정" onPress={() => { clearLayout(); setSample(value => value + 1); }} />
        <Action label="위치 초기화" onPress={reset} />
      </Row>
      <Row>
        <Action label="전체" active={!type} onPress={() => { if (type) { clearLayout(); setType(undefined); } }} />
        {dictionaryTypes.map(item => <Action key={item} label={item} active={type === item} onPress={() => { if (type !== item) { clearLayout(); setType(item); } }} />)}
      </Row>
      <View style={styles.metrics}>
        <Result testID="graph-metrics">
          {layout
            ? layout.nodes.length + ' / ' + layout.links + ' · layout ' + Math.round(layout.layoutMs) + ' ms · CPU ' + Math.round(layout.cpuMs) + ' ms · first ' + (firstMs ?? '…') + ' ms'
            : '레이아웃 계산 대기'}
        </Result>
        <Result testID="graph-gestures">{frames || '프레임 표본 대기'}{tapMs !== undefined && ' · tap JS ' + tapMs + ' ms'}</Result>
      </View>
      <GestureDetector gesture={gesture}>
        <View style={styles.viewport} onLayout={resize} collapsable={false} testID="graph-viewport">
          {layout && (
            <Animated.View pointerEvents="none" style={[styles.canvas, transform]}>
              <Svg width={viewport.width} height={viewport.height}>
                <Path d={layout.edgePath} stroke="#a7b8cd" strokeWidth={0.7} />
                {layout.nodes.map(node => <Circle key={node.id} cx={node.x} cy={node.y} r={radius} fill={colors[node.dictionaryType]} />)}
                {layout.nodes.slice(0, 18).map(node => (
                  <Text key={node.id} x={(node.x ?? 0) + 7} y={node.y} fontSize={8} fill="#182940">
                    {node.topic.length > 14 ? node.topic.slice(0, 14) + '…' : node.topic}
                  </Text>
                ))}
                {selected && <Circle cx={selected.x} cy={selected.y} r={10} stroke="#151f2d" strokeWidth={2} fill="none" />}
              </Svg>
            </Animated.View>
          )}
          <View pointerEvents="none" style={styles.selection}>
            <Result testID="graph-selection">{selected ? selected.topic + ' · ' + selected.dictionaryType + ' #' + selected.id : '노드를 선택하세요'}</Result>
          </View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 3 },
  metrics: { height: 65, overflow: 'hidden' },
  viewport: { flex: 1, overflow: 'hidden', backgroundColor: '#f4f8fc', borderColor: '#bac9db', borderWidth: 1 },
  canvas: { ...StyleSheet.absoluteFill, transformOrigin: 'top left' },
  selection: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#e5eaf1', paddingHorizontal: 6 },
});
