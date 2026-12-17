/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * Révélation éditoriale fluide : translation verticale subtile + opacité,
 * strictement compositor-only (transform + opacity).
 */
export function EditorialReveal({
  children,
  className = '',
  delay = 0,
  yOffset = 16
}: EditorialRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.55,
        delay,
        ease: EDITORIAL_EASE
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface EditorialImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  aspectClassName?: string;
  children?: React.ReactNode;
}

/**
 * Cadre photographique de presse : apparition soignée et zoom délicat au survol.
 */
export function EditorialImageFrame({
  src,
  alt,
  className = '',
  imgClassName = 'object-cover object-top',
  aspectClassName = 'aspect-[16/10]',
  children
}: EditorialImageFrameProps) {
  return (
    <div
      className={`relative overflow-hidden bg-[#ece8df] dark:bg-[#171d29] ${aspectClassName} ${className}`}
    >
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        initial={{ scale: 1.04, opacity: 0.9 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
        className={`w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03] ${imgClassName}`}
      />
      {children}
    </div>
  );
}

/**
 * Barre de progression de lecture ultra-fine en haut de fenêtre pour les articles longs.
 */
export function ReadingProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#277898] dark:bg-[#3d9ec2] origin-left z-50 pointer-events-none"
      aria-hidden="true"
    />
  );
}
