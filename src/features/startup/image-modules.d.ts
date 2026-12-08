// Metro turns an imported image into an asset id (a number) that an `Image` can show.
declare module '*.png' {
  const source: number;
  export default source;
}
