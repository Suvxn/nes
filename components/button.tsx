export default function Button({
	title,
	className = "px-4 py-2 text-sm",
}: {
	title: string;
	className?: string;
}) {
	return (
		<button className={`${className} border-[2px] outline-none border-white rounded-full text-white leading-tight tracking-tight uppercase font-medium font-helveticaNeue`}>
			{title}
		</button>
	);
}