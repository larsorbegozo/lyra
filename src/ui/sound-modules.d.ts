// Metro turns an imported sound into an asset id (a number) that expo-audio can play.
declare module '*.wav' {
  const source: number;
  export default source;
}

// The same for a background video, which expo-video plays.
declare module '*.mp4' {
  const source: number;
  export default source;
}
