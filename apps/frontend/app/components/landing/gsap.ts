import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

// Registered once here so every landing component gets the same plugin set.
gsap.registerPlugin(useGSAP, DrawSVGPlugin, ScrollTrigger, SplitText);

export { gsap, useGSAP, ScrollTrigger, SplitText };
