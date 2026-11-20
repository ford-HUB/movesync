// Native renderer (expo-gl). Hooks must come from the same entry as the Canvas they run in.
export { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber/native';

/** R3F native's loader polyfill accepts the `require()` asset id directly. */
export const modelUrl = (asset: number) => asset as unknown as string;

const UNPACK_FLIP_Y_WEBGL = 0x9240;
const UNPACK_ALIGNMENT = 0x0cf5;

/**
 * expo-gl implements only these two pixelStorei params and logs "EXGL: gl.pixelStorei() doesn't
 * support this parameter yet!" for the rest (it ignores them either way); three sets others on
 * every texture upload.
 */
export function adaptGLContext(gl: WebGLRenderingContext) {
  const pixelStorei = gl.pixelStorei.bind(gl);
  gl.pixelStorei = (pname: GLenum, param: GLint | GLboolean) => {
    if (pname === UNPACK_FLIP_Y_WEBGL || pname === UNPACK_ALIGNMENT) pixelStorei(pname, param);
  };
}
