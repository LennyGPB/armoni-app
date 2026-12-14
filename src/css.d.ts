// Imports CSS (styles NativeWind, modules CSS du web) : TypeScript 6 vérifie les imports à effet de bord.
declare module "*.css";
declare module "*.module.css" {
  const classes: Record<string, string>;
  export default classes;
}
