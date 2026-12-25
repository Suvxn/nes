"use client";
import { useCallback, useEffect, useState } from "react";
import { BsArrowLeft, BsArrowRight } from "react-icons/bs";
import { motion, useMotionValue, useSpring } from "framer-motion";

const CURSOR_SIZE = 100;
const SMOOTH_OPTIONS = { damping: 20, stiffness: 300, mass: 0.5 };

export default function Sticky() {
	const mouse = {
		x: useMotionValue(0),
		y: useMotionValue(0),
	};
	const [isVisible, setIsVisible] = useState(false);

	const smoothMouse = {
		x: useSpring(mouse.x, SMOOTH_OPTIONS),
		y: useSpring(mouse.y, SMOOTH_OPTIONS),
	};

	const manageMouseMove = useCallback((e: MouseEvent) => {
		const { clientX, clientY } = e;
		mouse.x.set(clientX - CURSOR_SIZE / 2.1);
		mouse.y.set(clientY - CURSOR_SIZE / 3.5);
	}, [mouse.x, mouse.y]);

	useEffect(() => {
		const sliderContainers = document.querySelectorAll(".slider-container");

		const handleMouseEnter = () => {
			setIsVisible(true);
			window.addEventListener("mousemove", manageMouseMove);
		};

		const handleMouseLeave = () => {
			setIsVisible(false);
			window.removeEventListener("mousemove", manageMouseMove);
		};

		sliderContainers.forEach((container) => {
			container.addEventListener("mouseenter", handleMouseEnter);
			container.addEventListener("mouseleave", handleMouseLeave);
		});

		return () => {
			window.removeEventListener("mousemove", manageMouseMove);
			sliderContainers.forEach((container) => {
				container.removeEventListener("mouseenter", handleMouseEnter);
				container.removeEventListener("mouseleave", handleMouseLeave);
			});
		};
	}, [manageMouseMove]);

	if (!isVisible) return null;

	return (
		<motion.div
			className="fixed left-0 top-0 rounded-[50px] z-[100] bg-white p-4 pointer-events-none will-change-transform"
			style={{
				x: smoothMouse.x,
				y: smoothMouse.y,
			}}>
			<div className="flex items-center gap-2 justify-center">
				<BsArrowLeft size={10} />
				<h1 className="text-black text-center uppercase font-helveticaNeue font-medium text-sm">
					Drag
				</h1>
				<BsArrowRight size={10} />
			</div>
		</motion.div>
	);
}
