// Metro turns an imported audio file into an asset id (a number) that expo-audio can play.
declare module '*.m4a' {
  const source: number;
  export default source;
}
