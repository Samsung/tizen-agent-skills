cmake_minimum_required(VERSION 3.8)
project(dali-demo CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

find_package(PkgConfig REQUIRED)
pkg_check_modules(DALI REQUIRED dali2-core dali2-adaptor dali2-toolkit)

add_executable(dali-demo src/main.cpp)
target_include_directories(dali-demo PRIVATE ${DALI_INCLUDE_DIRS})
target_link_libraries(dali-demo ${DALI_LIBRARIES})

# Window::Maximize is public API from DALi 3 (Tizen 11); Tizen 10 (DALi 2.4) lacks it.
include(CheckCXXSourceCompiles)
set(CMAKE_REQUIRED_INCLUDES ${DALI_INCLUDE_DIRS})
set(CMAKE_REQUIRED_LIBRARIES ${DALI_LDFLAGS})
check_cxx_source_compiles("
#include <dali/public-api/adaptor-framework/window.h>
int main() { Dali::Window w; w.Maximize(true); return 0; }" DALI_HAS_WINDOW_MAXIMIZE)
if(DALI_HAS_WINDOW_MAXIMIZE)
  target_compile_definitions(dali-demo PRIVATE DALI_DEMO_WINDOW_MAXIMIZE)
endif()

install(TARGETS dali-demo RUNTIME DESTINATION bin)
