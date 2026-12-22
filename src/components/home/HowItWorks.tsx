const steps = [
  {
    title: "Pick your sizes",
    text: "Retail bottles or wholesale packs. Minimums are checked for you.",
  },
  {
    title: "Delivery or pickup",
    text: "Choose your Abuja area to see the delivery fee, or collect from the shop.",
  },
  {
    title: "Pay and track",
    text: "Pay by bank transfer, then follow every step with your order number.",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-tint">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-12 md:gap-7 md:px-6 md:py-16">
        <h2 className="font-display text-[30px] font-extrabold md:text-[40px]">
          How ordering works
        </h2>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col gap-2.5 rounded-[18px] bg-white p-5 md:p-6"
            >
              <span className="font-display text-[32px] leading-none font-extrabold text-palm">
                {i + 1}
              </span>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="leading-normal text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
