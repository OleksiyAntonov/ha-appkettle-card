// SPDX-FileCopyrightText: 2026 Oleksiy Antonov
// SPDX-License-Identifier: Apache-2.0
// esbuild embeds the artwork as a data URL (--loader:.svg=dataurl).
declare module "*.svg" {
  const url: string;
  export default url;
}
