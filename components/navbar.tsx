"use client";

import Link from "next/link";
import Image from "next/image";
import { FiShield, FiUser } from "react-icons/fi";
import { logo } from "@/public";
import { Button, Menu } from "@/components";
import { useAuth } from "./auth-provider";

export default function Navbar() {
	const { user, registration, loading, openLogin, openRegister } = useAuth();
	const canAccessPortal =
		user?.role === "admin" || user?.role === "registration-team";

	const registerLabel =
		registration?.status === "accepted"
			? "Registered"
			: registration?.status === "pending"
			? "Pending"
			: registration?.status === "rejected"
			? "Rejected"
			: "Register";

	return (
		<div className="fixed top-0 left-0 w-full flex justify-between items-center py-5 px-4 sm:px-10 z-50 backdrop-blur-sm">
			<div className="flex flex-col gap-2">
				<Link href="/">
					<Image
						src={logo}
						alt="logo"
						width={180}
						height={180}
						priority
					/>
				</Link>
				<Link
					href="/"
					className="text-sm uppercase text-white font-medium tracking-tight leading-tight font-helveticaNeue">
					By E-Cell
				</Link>
			</div>
			<div className="hidden md:block">
				<Menu />
			</div>
			<div className="flex flex-wrap items-center justify-end gap-2">
				{canAccessPortal && (
					<Link
						href="/portal"
						className="inline-flex items-center gap-1.5 px-4 py-2 text-sm border-[2px] border-nes-gold bg-nes-gold/15 rounded-full text-nes-gold leading-tight tracking-tight uppercase font-medium font-helveticaNeue transition hover:bg-nes-gold hover:text-nes-dark">
						<FiShield size={14} />
						Portal
					</Link>
				)}

				{loading ? (
					<div className="h-9 w-28 animate-pulse rounded-full border border-white/30 bg-white/10" />
				) : user ? (
					<button
						type="button"
						onClick={openLogin}
						className="inline-flex items-center gap-2 rounded-full border-[2px] border-white/80 bg-nes-dark/70 pl-1.5 pr-3.5 py-1 text-sm uppercase font-medium text-white font-helveticaNeue transition hover:border-nes-gold">
						{user.avatar_url ? (
							// eslint-disable-next-line @next/next/no-img-element
							<img
								src={user.avatar_url}
								alt={user.name}
								referrerPolicy="no-referrer"
								className="h-6 w-6 rounded-full object-cover border border-nes-gold"
							/>
						) : (
							<span className="flex h-6 w-6 items-center justify-center rounded-full bg-nes-emerald text-nes-gold">
								<FiUser size={13} />
							</span>
						)}
						<span className="max-w-[110px] truncate text-xs tracking-tight">
							{user.name.split(" ")[0]}
						</span>
					</button>
				) : (
					<Button
						title="Login / Sign Up"
						onClick={openLogin}
					/>
				)}

				<Button
					title={registerLabel}
					onClick={openRegister}
				/>
			</div>
		</div>
	);
}
