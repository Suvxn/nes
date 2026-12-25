"use client";

export default function Button({
	title,
	className = "px-4 py-2 text-sm",
	onClick,
	type = "button",
}: {
	title: string;
	className?: string;
	onClick?: () => void;
	type?: "button" | "submit" | "reset";
}) {
	return (
		<button
			type={type}
			onClick={onClick}
			className={`${className} border-[2px] outline-none border-white rounded-full text-white leading-tight tracking-tight uppercase font-medium font-helveticaNeue transition hover:bg-white hover:text-[#071A17] cursor-pointer`}>
			{title}
		</button>
	);
}