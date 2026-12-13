// Static marketing copy. Figures are INDICATIVE (taken from the design storyboard) and are labelled as such in the UI.
export const STATS = [
  { icon: "route", value: 28, suffix: "+", label: "Highway Assets" },
  { icon: "layers", value: 940, prefix: "₹", suffix: "B+", label: "Assets" },
  { icon: "pin", value: 13, label: "States" },
  { icon: "car", value: 1.5, suffix: "M+", decimals: 1, label: "Daily Vehicles" },
  { icon: "hourglass", value: 21, suffix: " Years", label: "WA Residual Life" },
] as const;

export const MODELS = [
  { mode: "BOT", name: "Build-Operate-Transfer", image: "/images/project-hills.jpg", text: "The concessionaire finances, designs and builds the corridor, then operates and maintains it and collects tolls during the concession period before handing the asset back to the authority." },
  { mode: "TOT", name: "Toll-Operate-Transfer", image: "/images/project-city.jpg", text: "An already-built, operating highway is awarded for a fixed period. The concessionaire pays an upfront amount, then operates, maintains and collects tolls before transferring it back." },
  { mode: "HAM", name: "Hybrid Annuity Model", image: "/images/project-plains.jpg", text: "The authority pays a share of the construction cost during building; the developer builds and maintains the road and receives fixed annuity payments over the operating period." },
] as const;

export const PILLARS = [
  { icon: "leaf", title: "Green Infrastructure", text: "Planting, landscaping and eco-sensitive design along our corridors to protect biodiversity and soil." },
  { icon: "wind", title: "Carbon Reduction", text: "Efficient construction practices and operations that reduce emissions per kilometre built and maintained." },
  { icon: "droplets", title: "Water Conservation", text: "Rainwater harvesting, recharge structures and responsible water use at project sites." },
  { icon: "users", title: "Community Development", text: "Local hiring, skilling and CSR programmes that make highways a benefit to the communities they cross." },
] as const;
