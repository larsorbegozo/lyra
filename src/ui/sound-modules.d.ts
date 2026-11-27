// Metro turns an imported sound into an asset id (a number) that expo-audio can play.
declare module '*.wav' {
  const source: number;
  export default source;
}
